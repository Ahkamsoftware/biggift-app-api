#!/bin/bash
# ==============================================================================
# BigGift - EC2 Production Deployment Script
#
# Run this ONCE on a fresh Ubuntu 22.04 EC2 instance to install all dependencies
# and start the application. Subsequent deploys use: ./deploy.sh update
#
# Usage:
#   ./deploy.sh          → First-time full setup
#   ./deploy.sh update   → Pull latest code and rebuild containers
# ==============================================================================

set -euo pipefail

REPO_URL="https://github.com/Ahkamsoftware/biggift.git"   # ← change this
BRANCH="feature/latest_prod"                         # ← change to your deploy branch
APP_DIR="/opt/biggift"

COMPOSE="docker compose -f docker-compose.prod.yml"

RED='\033[0;31m'; GREEN='\033[0;32m'; YELLOW='\033[1;33m'; NC='\033[0m'
info()    { echo -e "${GREEN}[INFO]${NC} $*"; }
warn()    { echo -e "${YELLOW}[WARN]${NC} $*"; }
error()   { echo -e "${RED}[ERROR]${NC} $*"; exit 1; }

# ============================================================
# PRE-FLIGHT DISK CHECK & ROLLBACK FUNCTIONS
# ============================================================
MIN_DISK_SPACE_GB=2

# Read a variable from .env; prints nothing (and succeeds) when it is absent.
envval() {
    grep -m1 "^${1}=" .env 2>/dev/null | cut -d= -f2- || echo ""
}

secure_env_files() {
    local f
    for f in .env .env.production; do
        if [[ -f "$f" ]]; then chmod 600 "$f"; fi
    done
}

# Test nginx.conf in a throwaway container, so a broken file never reaches the live edge.
validate_nginx() {
    $COMPOSE run --rm --no-deps -T nginx nginx -t
}

# nginx.conf is a single-file mount: "git pull" replaces the file, and the running
# container keeps the old one until it is recreated. Reload only if nothing changed.
apply_nginx() {
    if $COMPOSE exec -T nginx cat /etc/nginx/nginx.conf 2>/dev/null | cmp -s - nginx/nginx.conf; then
        $COMPOSE exec -T nginx nginx -s reload
    else
        $COMPOSE up -d --no-deps --force-recreate nginx
    fi
}

check_disk_space() {
    info "Running pre-flight system disk space checks..."
    
    # Pre-emptively clear old build cache to avoid space issues later during the build
    info "Pre-emptively clearing old Docker builder cache..."
    docker builder prune -a -f --keep-storage 2GB >/dev/null 2>&1 || true

    local available_space_gb
    available_space_gb=$(df -BG / | awk 'NR==2 {print $4}' | sed 's/G//')
    
    info "Disk Space Check: Available space is ${available_space_gb} GB (Required: ${MIN_DISK_SPACE_GB} GB)."
    
    if [ "$available_space_gb" -lt "$MIN_DISK_SPACE_GB" ]; then
        warn "Disk space is below safe threshold (${available_space_gb} GB < ${MIN_DISK_SPACE_GB} GB)."
        warn "Initiating safe emergency cache pruning..."
        
        # Immediate Safe Prunes
        docker builder prune -a -f
        docker image prune -a -f
        docker system prune -f # Safe prune of stopped containers & dangling structures (volumes are preserved)
        
        available_space_gb=$(df -BG / | awk 'NR==2 {print $4}' | sed 's/G//')
        info "Post-cleanup available disk space: ${available_space_gb} GB."
        
        if [ "$available_space_gb" -lt "$MIN_DISK_SPACE_GB" ]; then
            error "CRITICAL: Insufficient disk space for safe build and deployment even after pruning. Upgrade your EBS volume."
        fi
    fi
    info "Pre-flight disk checks passed successfully."
}

rollback() {
    warn "CRITICAL: Healthcheck failed! Starting automatic rollback..."
    if docker image inspect biggift-api:previous > /dev/null 2>&1; then
        info "Restoring the previous image..."
        VERSION=previous $COMPOSE up -d --no-deps app celery_worker celery_beat
        warn "Previous image restored. Database migrations are NOT reverted: see RUNBOOK-incident.md."
    else
        warn "No previous image to roll back to."
    fi
}

# ============================================================
# UPDATE MODE — pull latest and rebuild
# ============================================================
if [[ "${1:-}" == "update" ]]; then
    info "--- STARTING PRODUCTION UPDATE ---"
    cd "$APP_DIR"
    secure_env_files

    # Run pre-flight check
    check_disk_space
    
    info "Pulling latest code..."
    git pull origin "$BRANCH"

    info "Validating nginx configuration..."
    validate_nginx || error "nginx.conf is invalid. Nothing was changed."

    if docker image inspect biggift-api:latest > /dev/null 2>&1; then
        docker tag biggift-api:latest biggift-api:previous
    fi

    if [[ -n "$(envval BACKUP_AGE_RECIPIENT)" ]]; then
        info "Taking a pre-deploy database snapshot..."
        ./deploy/backup.sh --local-only || error "Snapshot failed. Nothing was changed."
    else
        warn "BACKUP_AGE_RECIPIENT is not set: deploying WITHOUT a database snapshot."
    fi

    info "Rebuilding and restarting containers (BuildKit Optimized)..."
    export DOCKER_BUILDKIT=1
    export COMPOSE_DOCKER_CLI_BUILD=1

    if ! docker compose -f docker-compose.prod.yml build app; then
        warn "Docker Build failed! Freeing cache layers and aborting."
        docker builder prune -f
        exit 1
    fi

    info "Deploying updated containers..."
    docker compose -f docker-compose.prod.yml up -d --no-deps app celery_worker celery_beat

    # Post-deploy healthcheck validation loop
    info "Validating container health status..."
    HEALTH_PASSED=false
    for i in $(seq 1 12); do
        # 1. Check health directly inside the app container
        if docker compose -f docker-compose.prod.yml exec -T app curl -sf http://localhost:8000/health/ready > /dev/null 2>&1; then
            info "App container is online and healthy!"
            
            # 2. Apply nginx config and refresh its DNS entry for the new app container
            apply_nginx || warn "Failed to apply nginx configuration."

            # 3. Check health endpoint from nginx side (Port 80 maps to Nginx)
            if curl -sf http://localhost/health > /dev/null 2>&1; then
                info "Public gateway is online and routing correctly!"
                HEALTH_PASSED=true
                break
            fi
        fi
        warn "  Service initializing... (Attempt $i/12)"
        sleep 10
    done

    if [ "$HEALTH_PASSED" = false ]; then
        warn "--------------------------------------------------------"
        warn "PRINTING APP CONTAINER LOGS FOR TROUBLESHOOTING:"
        warn "--------------------------------------------------------"
        docker compose -f docker-compose.prod.yml logs --tail=50 app || true
        warn "--------------------------------------------------------"
        rollback
        error "Deployment failed health checks. Reverted to previous state."
    fi

    # Post-deployment housecleaning
    info "Performing safe cleanup of obsolete containers and layers..."
    docker image prune -f
    docker builder prune -f --keep-storage 2GB
    
    docker compose -f docker-compose.prod.yml ps
    info "--- PRODUCTION UPDATE COMPLETED SUCCESSFULLY ---"
    exit 0
fi

# ============================================================
# FIRST-TIME SETUP
# ============================================================

info "Starting BigGift production setup on Ubuntu 22.04..."

# --- 1. System packages -------------------------------------------------------
info "Updating system packages..."
sudo apt-get update -qq
sudo apt-get install -y --no-install-recommends \
    curl git ca-certificates gnupg lsb-release ufw

# --- 2. Docker CE -------------------------------------------------------------
if ! command -v docker &>/dev/null; then
    info "Installing Docker CE..."
    sudo install -m 0755 -d /etc/apt/keyrings
    curl -fsSL https://download.docker.com/linux/ubuntu/gpg \
        | sudo gpg --dearmor -o /etc/apt/keyrings/docker.gpg
    sudo chmod a+r /etc/apt/keyrings/docker.gpg

    echo \
      "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] \
       https://download.docker.com/linux/ubuntu \
       $(lsb_release -cs) stable" \
        | sudo tee /etc/apt/sources.list.d/docker.list > /dev/null

    sudo apt-get update -qq
    sudo apt-get install -y docker-ce docker-ce-cli containerd.io \
        docker-buildx-plugin docker-compose-plugin

    # Allow current user to run docker without sudo
    sudo usermod -aG docker "$USER"
    info "Docker installed. NOTE: Log out and back in (or run 'newgrp docker') for group change to take effect."
else
    info "Docker already installed: $(docker --version)"
fi

# --- 3. Firewall --------------------------------------------------------------
info "Configuring UFW firewall..."
sudo ufw --force reset
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow 22/tcp   comment 'SSH'
sudo ufw allow 80/tcp   comment 'HTTP'
sudo ufw allow 443/tcp  comment 'HTTPS'
sudo ufw --force enable
info "Firewall configured (22, 80, 443 open)."

# --- 4. Clone repository ------------------------------------------------------
if [[ -d "$APP_DIR/.git" ]]; then
    info "Repository already exists at $APP_DIR, pulling latest..."
    cd "$APP_DIR"
    git fetch origin
    git checkout "$BRANCH"
    git pull origin "$BRANCH"
else
    info "Cloning repository to $APP_DIR..."
    sudo git clone -b "$BRANCH" "$REPO_URL" "$APP_DIR"
    sudo chown -R "$USER:$USER" "$APP_DIR"
fi

cd "$APP_DIR"

# --- 5. Environment file ------------------------------------------------------
if [[ ! -f .env ]]; then
    warn ".env not found. Copying from .env.production template..."
    cp .env.production .env
    chmod 600 .env
    echo ""
    warn "======================================================"
    warn "  IMPORTANT: Edit .env before continuing!"
    warn "  Fill in all CHANGE_ME values, then re-run this script."
    warn "======================================================"
    echo ""
    error "Aborting. Set up .env first."
fi

secure_env_files

# Validate required env vars (missing, empty and CHANGE_ME all fail)
REQUIRED_VARS=(POSTGRES_PASSWORD SECURITY_SECRET_KEY SECURITY_SUPERADMIN_PASSWORD)
for var in "${REQUIRED_VARS[@]}"; do
    value="$(envval "$var")"
    if [[ -z "$value" || "$value" == CHANGE_ME* ]]; then
        error "Required variable ${var} is not set in .env"
    fi
done
info ".env validation passed."

# --- 6. Create SSL directory (nginx needs it even before certs exist) ---------
mkdir -p nginx/ssl

# --- 7. Build and start -------------------------------------------------------
info "Building Docker images (this may take a few minutes)..."
docker compose -f docker-compose.prod.yml build

validate_nginx || error "nginx.conf is invalid. Services were not started."

info "Starting services..."
docker compose -f docker-compose.prod.yml up -d postgres redis
info "Waiting 15s for postgres to initialize on first boot..."
sleep 15

docker compose -f docker-compose.prod.yml up -d app celery_worker celery_beat nginx

# --- 8. Health check ----------------------------------------------------------
info "Waiting for app to be ready..."
for i in $(seq 1 12); do
    if curl -sf http://localhost/health > /dev/null 2>&1; then
        info "App is healthy!"
        break
    fi
    echo "  Waiting... ($i/12)"
    sleep 10
done

docker compose -f docker-compose.prod.yml ps

echo ""
info "======================================================"
info "  Deployment complete!"
info "  API is running at http://$(curl -s ifconfig.me)"
info ""
info "  Next step — get an SSL certificate:"
info "    sudo apt-get install -y certbot python3-certbot-nginx"
info "    sudo certbot --nginx -d YOUR_DOMAIN"
info "    Then update nginx/nginx.conf with your domain and restart nginx."
info "======================================================"

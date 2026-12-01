# SSL Certificate Placeholder
# Place your SSL certificates here for production

# Generate self-signed certificate for testing:
# openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
#   -keyout key.pem -out cert.pem \
#   -subj "/C=IN/ST=State/L=City/O=Organization/CN=localhost"

# For production, use Let's Encrypt:
# certbot certonly --standalone -d your-domain.com
# Then copy:
#   /etc/letsencrypt/live/your-domain.com/fullchain.pem -> cert.pem
#   /etc/letsencrypt/live/your-domain.com/privkey.pem -> key.pem

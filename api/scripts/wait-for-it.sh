#!/bin/sh
# ==============================================================================
# wait-for-it.sh - Wait for service to be available
# Usage: ./wait-for-it.sh postgres:5432 -- command
# ==============================================================================

set -e

host="$1"
shift
cmd="$@"

until nc -z -v -w30 $host 2>/dev/null
do
  echo "Waiting for $host to be available..."
  sleep 2
done

echo "$host is available"
exec $cmd

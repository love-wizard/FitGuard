#!/bin/bash

# Development SSL Certificate Generation Script
# This script generates self-signed SSL certificates for development environment

set -e

# Configuration
CERT_DIR="/Users/zhongyunxiao/git/kode_project/docker/nginx/ssl"
CERT_NAME="fitguard-dev"
DOMAIN="localhost"
COUNTRY="CN"
STATE="Zhejiang"
CITY="Hangzhou"
ORG="FitGuard Pro"
ORG_UNIT="Development"
EMAIL="dev@fitguard.com"

echo "Generating development SSL certificates..."

# Create SSL directory if it doesn't exist
mkdir -p "$CERT_DIR"

# Generate private key
echo "Generating private key..."
openssl genrsa -out "$CERT_DIR/key.pem" 2048

# Generate certificate signing request
echo "Generating certificate signing request..."
openssl req -new -key "$CERT_DIR/key.pem" -out "$CERT_DIR/cert.csr" -subj "/C=$COUNTRY/ST=$STATE/L=$CITY/O=$ORG/OU=$ORG_UNIT/CN=$DOMAIN/emailAddress=$EMAIL"

# Generate self-signed certificate
echo "Generating self-signed certificate..."
openssl x509 -req -days 365 -in "$CERT_DIR/cert.csr" -signkey "$CERT_DIR/key.pem" -out "$CERT_DIR/cert.pem"

# Generate certificate with Subject Alternative Names (SAN)
echo "Generating certificate with SAN..."
openssl req -new -x509 -key "$CERT_DIR/key.pem" -out "$CERT_DIR/cert-san.pem" -days 365 -subj "/C=$COUNTRY/ST=$STATE/L=$CITY/O=$ORG/OU=$ORG_UNIT/CN=$DOMAIN/emailAddress=$EMAIL" -extensions v3_req -config <(
cat <<EOF
[req]
distinguished_name = req_distinguished_name
req_extensions = v3_req
prompt = no

[req_distinguished_name]
C = $COUNTRY
ST = $STATE
L = $CITY
O = $ORG
OU = $ORG_UNIT
CN = $DOMAIN
emailAddress = $EMAIL

[v3_req]
keyUsage = keyEncipherment, dataEncipherment
extendedKeyUsage = serverAuth
subjectAltName = @alt_names

[alt_names]
DNS.1 = $DOMAIN
DNS.2 = *.localhost
DNS.3 = localhost
IP.1 = 127.0.0.1
IP.2 = ::1
EOF
)

# Set proper permissions
chmod 600 "$CERT_DIR/key.pem"
chmod 644 "$CERT_DIR/cert.pem"
chmod 644 "$CERT_DIR/cert-san.pem"

# Clean up CSR file
rm "$CERT_DIR/cert.csr"

echo "SSL certificates generated successfully!"
echo "Certificate files:"
echo "  Private Key: $CERT_DIR/key.pem"
echo "  Certificate: $CERT_DIR/cert.pem"
echo "  Certificate (SAN): $CERT_DIR/cert-san.pem"

# Display certificate information
echo ""
echo "Certificate information:"
openssl x509 -in "$CERT_DIR/cert-san.pem" -text -noout | grep -A 2 "Subject:"
openssl x509 -in "$CERT_DIR/cert-san.pem" -text -noout | grep -A 5 "Subject Alternative Name"

echo ""
echo "To use these certificates in your development environment:"
echo "1. Update your docker-compose.dev.yml to use the SSL certificates"
echo "2. Access your application via https://localhost"
echo "3. Accept the self-signed certificate warning in your browser"
echo ""
echo "Note: These are self-signed certificates for development only."
echo "Do not use them in production environments."

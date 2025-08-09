#!/bin/bash

echo "🚀 Setting up Vyapar Billing Database with Docker..."

# Check if Docker is installed
if ! command -v docker &> /dev/null; then
    echo "❌ Docker is not installed. Please install Docker first."
    exit 1
fi

# Check if Docker Compose is installed
if ! command -v docker-compose &> /dev/null; then
    echo "❌ Docker Compose is not installed. Please install Docker Compose first."
    exit 1
fi

# Create .env file for MySQL configuration
echo "📝 Creating .env file for MySQL configuration..."
cat > .env << EOF
# Database Configuration
DB_TYPE=mysql
DB_HOST=localhost
DB_PORT=3307
DB_NAME=vyapar_billing
DB_USERNAME=vyapar_user
DB_PASSWORD=vyapar_password
DB_PATH=./database.sqlite # Only for SQLite

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_EXPIRES_IN=24h

# Server Configuration
PORT=3000
NODE_ENV=development

# Sync Configuration
SYNC_INTERVAL=30000 # 30 seconds
SYNC_ENABLED=true
NODE_ID=node-001 # Unique identifier for this node

# Barcode Configuration
BARCODE_PREFIX=890 # Default prefix for generated barcodes

# File Upload
UPLOAD_PATH=./uploads
MAX_FILE_SIZE=10485760 # 10MB

# Logging
LOG_LEVEL=info
EOF

echo "✅ .env file created successfully!"

# Start the database containers
echo "🐳 Starting MySQL database with Docker Compose..."
docker-compose up -d mysql

echo "⏳ Waiting for MySQL to be ready..."
sleep 30

# Check if MySQL is running
if docker-compose ps mysql | grep -q "Up"; then
    echo "✅ MySQL database is running successfully!"
    echo ""
    echo "📊 Database Information:"
    echo "   Host: localhost"
    echo "   Port: 3307"
    echo "   Database: vyapar_billing"
    echo "   Username: vyapar_user"
    echo "   Password: vyapar_password"
    echo ""
    echo "🌐 phpMyAdmin is available at: http://localhost:8080"
    echo "   Username: root"
    echo "   Password: rootpassword"
    echo ""
    echo "🔧 To start your application, run:"
    echo "   npm install"
    echo "   npm run dev"
    echo ""
    echo "🛑 To stop the database, run:"
    echo "   docker-compose down"
else
    echo "❌ Failed to start MySQL database. Check the logs with:"
    echo "   docker-compose logs mysql"
fi 
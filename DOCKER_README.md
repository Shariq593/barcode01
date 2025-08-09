# Running Database with Docker

This guide will help you set up and run the MySQL database for the Vyapar Billing application using Docker.

## Prerequisites

- Docker installed on your system
- Docker Compose installed on your system

## Quick Start

### Option 1: Using the Setup Script (Recommended)

1. Run the setup script:
   ```bash
   ./docker-setup.sh
   ```

This script will:
- Check if Docker is installed
- Create a `.env` file with MySQL configuration
- Start the MySQL database container
- Provide you with connection details

### Option 2: Manual Setup

1. Create a `.env` file with MySQL configuration:
   ```bash
   cp env.example .env
   ```
   
   Then edit `.env` and change:
   ```
   DB_TYPE=mysql
   DB_HOST=localhost
   DB_PORT=3306
   DB_NAME=vyapar_billing
   DB_USERNAME=vyapar_user
   DB_PASSWORD=vyapar_password
   ```

2. Start the database:
   ```bash
   docker-compose up -d mysql
   ```

3. Wait for MySQL to be ready (about 30 seconds), then start your application:
   ```bash
   npm install
   npm run dev
   ```

## Database Information

- **Host**: localhost
- **Port**: 3306
- **Database**: vyapar_billing
- **Username**: vyapar_user
- **Password**: vyapar_password

## phpMyAdmin (Optional)

A phpMyAdmin instance is also available for database management:

- **URL**: http://localhost:8080
- **Username**: root
- **Password**: rootpassword

## Useful Commands

### Start the database
```bash
docker-compose up -d mysql
```

### Start with phpMyAdmin
```bash
docker-compose up -d
```

### View logs
```bash
docker-compose logs mysql
```

### Stop the database
```bash
docker-compose down
```

### Stop and remove volumes (WARNING: This will delete all data)
```bash
docker-compose down -v
```

### Restart the database
```bash
docker-compose restart mysql
```

## Troubleshooting

### Database connection issues
1. Make sure the MySQL container is running:
   ```bash
   docker-compose ps
   ```

2. Check the logs for any errors:
   ```bash
   docker-compose logs mysql
   ```

3. Wait a bit longer for MySQL to fully initialize (it can take up to 1-2 minutes on first run)

### Port conflicts
If port 3306 is already in use, you can modify the `docker-compose.yml` file to use a different port:
```yaml
ports:
  - "3307:3306"  # Change 3306 to 3307
```

Then update your `.env` file:
```
DB_PORT=3307
```

### Data persistence
The database data is stored in a Docker volume named `mysql_data`. This ensures your data persists between container restarts.

## Switching Back to SQLite

If you want to switch back to SQLite (for development or testing):

1. Stop the MySQL container:
   ```bash
   docker-compose down
   ```

2. Update your `.env` file:
   ```
   DB_TYPE=sqlite
   DB_PATH=./database.sqlite
   ```

3. Start your application normally:
   ```bash
   npm run dev
   ```

## Security Notes

- The default passwords in this setup are for development only
- For production, change all passwords in the `docker-compose.yml` and `.env` files
- Consider using Docker secrets or environment variables for sensitive data in production 
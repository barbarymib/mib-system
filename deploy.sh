#!/bin/bash

# MiB Technology System Deployment Script
# Usage: ./deploy.sh [environment] [action]
# Environment: development, staging, production
# Action: build, up, down, restart, logs

set -e

# Default values
ENVIRONMENT=${1:-development}
ACTION=${2:-up}

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Function to check if Docker is running
check_docker() {
    if ! docker info > /dev/null 2>&1; then
        print_error "Docker is not running. Please start Docker and try again."
        exit 1
    fi
}

# Function to check if required files exist
check_requirements() {
    local env_file=".env.${ENVIRONMENT}"
    
    if [ ! -f "$env_file" ]; then
        print_error "Environment file $env_file not found!"
        print_warning "Please create $env_file based on .env.example"
        exit 1
    fi
    
    if [ ! -f "docker-compose.yml" ]; then
        print_error "docker-compose.yml not found!"
        exit 1
    fi
}

# Function to backup database
backup_database() {
    if [ "$ENVIRONMENT" = "production" ]; then
        print_status "Creating database backup..."
        local backup_file="backup_$(date +%Y%m%d_%H%M%S).sql"
        
        docker-compose exec mysql mysqldump -u root -pmib_root_password mib_technology_system > "backups/$backup_file"
        
        if [ $? -eq 0 ]; then
            print_success "Database backup created: backups/$backup_file"
        else
            print_warning "Database backup failed, but continuing with deployment..."
        fi
    fi
}

# Function to build images
build_images() {
    print_status "Building Docker images for $ENVIRONMENT environment..."
    
    # Copy environment file
    cp ".env.${ENVIRONMENT}" .env
    
    # Build images
    docker-compose build --no-cache
    
    if [ $? -eq 0 ]; then
        print_success "Docker images built successfully"
    else
        print_error "Failed to build Docker images"
        exit 1
    fi
}

# Function to start services
start_services() {
    print_status "Starting services for $ENVIRONMENT environment..."
    
    # Copy environment file
    cp ".env.${ENVIRONMENT}" .env
    
    # Start services
    docker-compose up -d
    
    if [ $? -eq 0 ]; then
        print_success "Services started successfully"
        print_status "Waiting for services to be healthy..."
        
        # Wait for services to be healthy
        sleep 30
        
        # Check service health
        check_health
    else
        print_error "Failed to start services"
        exit 1
    fi
}

# Function to stop services
stop_services() {
    print_status "Stopping services..."
    
    docker-compose down
    
    if [ $? -eq 0 ]; then
        print_success "Services stopped successfully"
    else
        print_error "Failed to stop services"
        exit 1
    fi
}

# Function to restart services
restart_services() {
    print_status "Restarting services..."
    
    stop_services
    start_services
}

# Function to check service health
check_health() {
    print_status "Checking service health..."
    
    local services=("mysql" "backend" "web" "nginx")
    local all_healthy=true
    
    for service in "${services[@]}"; do
        local health=$(docker-compose ps -q $service | xargs docker inspect --format='{{.State.Health.Status}}' 2>/dev/null || echo "unknown")
        
        if [ "$health" = "healthy" ]; then
            print_success "$service is healthy"
        else
            print_warning "$service health status: $health"
            all_healthy=false
        fi
    done
    
    if [ "$all_healthy" = true ]; then
        print_success "All services are healthy"
        print_status "Application is available at: http://localhost"
        if [ "$ENVIRONMENT" = "development" ]; then
            print_status "PhpMyAdmin is available at: http://localhost:8080"
        fi
    else
        print_warning "Some services may not be fully ready. Check logs with: ./deploy.sh $ENVIRONMENT logs"
    fi
}

# Function to show logs
show_logs() {
    print_status "Showing logs for $ENVIRONMENT environment..."
    docker-compose logs -f --tail=100
}

# Function to clean up
cleanup() {
    print_status "Cleaning up unused Docker resources..."
    
    docker system prune -f
    docker volume prune -f
    
    print_success "Cleanup completed"
}

# Main execution
main() {
    print_status "MiB Technology System Deployment"
    print_status "Environment: $ENVIRONMENT"
    print_status "Action: $ACTION"
    
    # Check prerequisites
    check_docker
    check_requirements
    
    # Create necessary directories
    mkdir -p backups
    mkdir -p backend/logs
    mkdir -p backend/uploads
    
    case $ACTION in
        "build")
            build_images
            ;;
        "up")
            start_services
            ;;
        "down")
            stop_services
            ;;
        "restart")
            restart_services
            ;;
        "logs")
            show_logs
            ;;
        "health")
            check_health
            ;;
        "backup")
            backup_database
            ;;
        "cleanup")
            cleanup
            ;;
        "deploy")
            if [ "$ENVIRONMENT" = "production" ]; then
                backup_database
            fi
            build_images
            start_services
            ;;
        *)
            print_error "Unknown action: $ACTION"
            echo "Available actions: build, up, down, restart, logs, health, backup, cleanup, deploy"
            exit 1
            ;;
    esac
}

# Run main function
main "$@"
# MiB Technology System Deployment Script for Windows
# Usage: .\deploy.ps1 [environment] [action]
# Environment: development, staging, production
# Action: build, up, down, restart, logs

param(
    [string]$Environment = "development",
    [string]$Action = "up"
)

# Function to print colored output
function Write-Status {
    param([string]$Message)
    Write-Host "[INFO] $Message" -ForegroundColor Blue
}

function Write-Success {
    param([string]$Message)
    Write-Host "[SUCCESS] $Message" -ForegroundColor Green
}

function Write-Warning {
    param([string]$Message)
    Write-Host "[WARNING] $Message" -ForegroundColor Yellow
}

function Write-Error {
    param([string]$Message)
    Write-Host "[ERROR] $Message" -ForegroundColor Red
}

# Function to check if Docker is running
function Test-Docker {
    try {
        docker info | Out-Null
        return $true
    }
    catch {
        Write-Error "Docker is not running. Please start Docker Desktop and try again."
        exit 1
    }
}

# Function to check if required files exist
function Test-Requirements {
    $envFile = ".env.$Environment"
    
    if (-not (Test-Path $envFile)) {
        Write-Error "Environment file $envFile not found!"
        Write-Warning "Please create $envFile based on .env.example"
        exit 1
    }
    
    if (-not (Test-Path "docker-compose.yml")) {
        Write-Error "docker-compose.yml not found!"
        exit 1
    }
}

# Function to backup database
function Backup-Database {
    if ($Environment -eq "production") {
        Write-Status "Creating database backup..."
        $backupFile = "backup_$(Get-Date -Format 'yyyyMMdd_HHmmss').sql"
        $backupPath = "backups\$backupFile"
        
        try {
            docker-compose exec mysql mysqldump -u root -pmib_root_password mib_technology_system > $backupPath
            Write-Success "Database backup created: $backupPath"
        }
        catch {
            Write-Warning "Database backup failed, but continuing with deployment..."
        }
    }
}

# Function to build images
function Build-Images {
    Write-Status "Building Docker images for $Environment environment..."
    
    # Copy environment file
    Copy-Item ".env.$Environment" ".env" -Force
    
    # Build images
    try {
        docker-compose build --no-cache
        Write-Success "Docker images built successfully"
    }
    catch {
        Write-Error "Failed to build Docker images"
        exit 1
    }
}

# Function to start services
function Start-Services {
    Write-Status "Starting services for $Environment environment..."
    
    # Copy environment file
    Copy-Item ".env.$Environment" ".env" -Force
    
    # Start services
    try {
        docker-compose up -d
        Write-Success "Services started successfully"
        Write-Status "Waiting for services to be healthy..."
        
        # Wait for services to be healthy
        Start-Sleep -Seconds 30
        
        # Check service health
        Test-Health
    }
    catch {
        Write-Error "Failed to start services"
        exit 1
    }
}

# Function to stop services
function Stop-Services {
    Write-Status "Stopping services..."
    
    try {
        docker-compose down
        Write-Success "Services stopped successfully"
    }
    catch {
        Write-Error "Failed to stop services"
        exit 1
    }
}

# Function to restart services
function Restart-Services {
    Write-Status "Restarting services..."
    
    Stop-Services
    Start-Services
}

# Function to check service health
function Test-Health {
    Write-Status "Checking service health..."
    
    $services = @("mysql", "backend", "web", "nginx")
    $allHealthy = $true
    
    foreach ($service in $services) {
        try {
            $containerId = docker-compose ps -q $service
            if ($containerId) {
                $health = docker inspect --format='{{.State.Health.Status}}' $containerId 2>$null
                if ($health -eq "healthy") {
                    Write-Success "$service is healthy"
                }
                else {
                    Write-Warning "$service health status: $health"
                    $allHealthy = $false
                }
            }
            else {
                Write-Warning "$service container not found"
                $allHealthy = $false
            }
        }
        catch {
            Write-Warning "$service health check failed"
            $allHealthy = $false
        }
    }
    
    if ($allHealthy) {
        Write-Success "All services are healthy"
        Write-Status "Application is available at: http://localhost"
        if ($Environment -eq "development") {
            Write-Status "PhpMyAdmin is available at: http://localhost:8080"
        }
    }
    else {
        Write-Warning "Some services may not be fully ready. Check logs with: .\deploy.ps1 $Environment logs"
    }
}

# Function to show logs
function Show-Logs {
    Write-Status "Showing logs for $Environment environment..."
    docker-compose logs -f --tail=100
}

# Function to clean up
function Invoke-Cleanup {
    Write-Status "Cleaning up unused Docker resources..."
    
    docker system prune -f
    docker volume prune -f
    
    Write-Success "Cleanup completed"
}

# Main execution
function Main {
    Write-Status "MiB Technology System Deployment"
    Write-Status "Environment: $Environment"
    Write-Status "Action: $Action"
    
    # Check prerequisites
    Test-Docker
    Test-Requirements
    
    # Create necessary directories
    if (-not (Test-Path "backups")) { New-Item -ItemType Directory -Path "backups" }
    if (-not (Test-Path "backend\logs")) { New-Item -ItemType Directory -Path "backend\logs" -Force }
    if (-not (Test-Path "backend\uploads")) { New-Item -ItemType Directory -Path "backend\uploads" -Force }
    
    switch ($Action) {
        "build" {
            Build-Images
        }
        "up" {
            Start-Services
        }
        "down" {
            Stop-Services
        }
        "restart" {
            Restart-Services
        }
        "logs" {
            Show-Logs
        }
        "health" {
            Test-Health
        }
        "backup" {
            Backup-Database
        }
        "cleanup" {
            Invoke-Cleanup
        }
        "deploy" {
            if ($Environment -eq "production") {
                Backup-Database
            }
            Build-Images
            Start-Services
        }
        default {
            Write-Error "Unknown action: $Action"
            Write-Host "Available actions: build, up, down, restart, logs, health, backup, cleanup, deploy"
            exit 1
        }
    }
}

# Run main function
Main
# Deployment Guide

This guide provides detailed instructions for deploying the Shopify Bundle App to various environments.

## Deploying to Heroku

### Prerequisites

- [Heroku CLI](https://devcenter.heroku.com/articles/heroku-cli) installed
- Heroku account
- Git repository initialized

### Steps

1. **Login to Heroku**

   ```bash
   heroku login
   ```

2. **Create a new Heroku app**

   ```bash
   heroku create your-app-name
   ```

3. **Add MongoDB add-on**

   ```bash
   heroku addons:create mongodb:sandbox
   ```

   Alternatively, you can use MongoDB Atlas and set the connection string manually:

   ```bash
   heroku config:set MONGODB_URI=your_mongodb_connection_string
   ```

4. **Set environment variables**

   ```bash
   heroku config:set SHOPIFY_API_KEY=your_shopify_api_key
   heroku config:set SHOPIFY_API_SECRET=your_shopify_api_secret
   heroku config:set HOST=https://your-app-name.herokuapp.com
   ```

5. **Deploy the app**

   ```bash
   git push heroku main
   ```

6. **Open the app**

   ```bash
   heroku open
   ```

## Deploying to AWS

### Prerequisites

- AWS account
- SSH key pair for EC2 instance
- Basic knowledge of AWS services

### Steps

1. **Launch an EC2 instance**

   - Use Amazon Linux 2 or Ubuntu Server
   - Choose an instance type (t2.micro for testing, t2.small or larger for production)
   - Configure security groups to allow HTTP (80), HTTPS (443), and SSH (22)
   - Launch the instance with your key pair

2. **Connect to your instance**

   ```bash
   ssh -i your-key.pem ec2-user@your-instance-public-dns
   ```

3. **Install Node.js**

   ```bash
   # For Amazon Linux 2
   curl -sL https://rpm.nodesource.com/setup_16.x | sudo bash -
   sudo yum install -y nodejs

   # For Ubuntu
   curl -sL https://deb.nodesource.com/setup_16.x | sudo -E bash -
   sudo apt-get install -y nodejs
   ```

4. **Install MongoDB**

   ```bash
   # For Amazon Linux 2
   echo "[mongodb-org-5.0]
   name=MongoDB Repository
   baseurl=https://repo.mongodb.org/yum/amazon/2/mongodb-org/5.0/x86_64/
   gpgcheck=1
   enabled=1
   gpgkey=https://www.mongodb.org/static/pgp/server-5.0.asc" | sudo tee /etc/yum.repos.d/mongodb-org-5.0.repo
   sudo yum install -y mongodb-org
   sudo systemctl start mongod
   sudo systemctl enable mongod

   # For Ubuntu
   wget -qO - https://www.mongodb.org/static/pgp/server-5.0.asc | sudo apt-key add -
   echo "deb [ arch=amd64,arm64 ] https://repo.mongodb.org/apt/ubuntu focal/mongodb-org/5.0 multiverse" | sudo tee /etc/apt/sources.list.d/mongodb-org-5.0.list
   sudo apt-get update
   sudo apt-get install -y mongodb-org
   sudo systemctl start mongod
   sudo systemctl enable mongod
   ```

5. **Clone the repository**

   ```bash
   git clone https://github.com/yourusername/shopify-bundle-app.git
   cd shopify-bundle-app
   ```

6. **Install dependencies**

   ```bash
   npm install
   cd client
   npm install
   npm run build
   cd ..
   ```

7. **Create environment variables**

   ```bash
   echo "SHOPIFY_API_KEY=your_shopify_api_key
   SHOPIFY_API_SECRET=your_shopify_api_secret
   MONGODB_URI=mongodb://localhost:27017/shopify-bundle-app
   PORT=8081
   HOST=https://your-domain.com" > .env
   ```

8. **Install PM2 and start the app**

   ```bash
   npm install -g pm2
   pm2 start server.js
   pm2 startup
   pm2 save
   ```

9. **Set up Nginx as a reverse proxy**

   ```bash
   sudo yum install -y nginx  # For Amazon Linux 2
   # OR
   sudo apt-get install -y nginx  # For Ubuntu

   sudo nano /etc/nginx/conf.d/shopify-bundle-app.conf
   ```

   Add the following configuration:

   ```nginx
   server {
       listen 80;
       server_name your-domain.com;

       location / {
           proxy_pass http://localhost:8081;
           proxy_http_version 1.1;
           proxy_set_header Upgrade $http_upgrade;
           proxy_set_header Connection 'upgrade';
           proxy_set_header Host $host;
           proxy_cache_bypass $http_upgrade;
       }
   }
   ```

   ```bash
   sudo nginx -t  # Test the configuration
   sudo systemctl restart nginx
   sudo systemctl enable nginx
   ```

10. **Set up SSL with Let's Encrypt**

    ```bash
    # For Amazon Linux 2
    sudo amazon-linux-extras install epel
    sudo yum install -y certbot python-certbot-nginx

    # For Ubuntu
    sudo apt-get install -y certbot python3-certbot-nginx

    sudo certbot --nginx -d your-domain.com
    ```

## Deploying to Digital Ocean

### Prerequisites

- Digital Ocean account
- Droplet with Ubuntu installed

### Steps

1. **Create a new Droplet**

   - Choose Ubuntu 20.04 LTS
   - Choose a plan (Basic is sufficient for most cases)
   - Choose a datacenter region close to your users
   - Add SSH keys for secure access

2. **Connect to your Droplet**

   ```bash
   ssh root@your-droplet-ip
   ```

3. **Update the system**

   ```bash
   apt update && apt upgrade -y
   ```

4. **Install Node.js**

   ```bash
   curl -sL https://deb.nodesource.com/setup_16.x | sudo -E bash -
   apt-get install -y nodejs
   ```

5. **Install MongoDB**

   ```bash
   wget -qO - https://www.mongodb.org/static/pgp/server-5.0.asc | apt-key add -
   echo "deb [ arch=amd64,arm64 ] https://repo.mongodb.org/apt/ubuntu focal/mongodb-org/5.0 multiverse" | tee /etc/apt/sources.list.d/mongodb-org-5.0.list
   apt-get update
   apt-get install -y mongodb-org
   systemctl start mongod
   systemctl enable mongod
   ```

6. **Clone the repository**

   ```bash
   git clone https://github.com/yourusername/shopify-bundle-app.git
   cd shopify-bundle-app
   ```

7. **Install dependencies**

   ```bash
   npm install
   cd client
   npm install
   npm run build
   cd ..
   ```

8. **Create environment variables**

   ```bash
   echo "SHOPIFY_API_KEY=your_shopify_api_key
   SHOPIFY_API_SECRET=your_shopify_api_secret
   MONGODB_URI=mongodb://localhost:27017/shopify-bundle-app
   PORT=8081
   HOST=https://your-domain.com" > .env
   ```

9. **Install PM2 and start the app**

   ```bash
   npm install -g pm2
   pm2 start server.js
   pm2 startup
   pm2 save
   ```

10. **Set up Nginx as a reverse proxy**

    ```bash
    apt-get install -y nginx
    nano /etc/nginx/sites-available/shopify-bundle-app
    ```

    Add the following configuration:

    ```nginx
    server {
        listen 80;
        server_name your-domain.com;

        location / {
            proxy_pass http://localhost:8081;
            proxy_http_version 1.1;
            proxy_set_header Upgrade $http_upgrade;
            proxy_set_header Connection 'upgrade';
            proxy_set_header Host $host;
            proxy_cache_bypass $http_upgrade;
        }
    }
    ```

    ```bash
    ln -s /etc/nginx/sites-available/shopify-bundle-app /etc/nginx/sites-enabled/
    nginx -t  # Test the configuration
    systemctl restart nginx
    systemctl enable nginx
    ```

11. **Set up SSL with Let's Encrypt**

    ```bash
    apt-get install -y certbot python3-certbot-nginx
    certbot --nginx -d your-domain.com
    ```

## Shopify App Store Submission

Once your app is deployed, you can submit it to the Shopify App Store:

1. **Complete your app listing**
   - Create compelling app screenshots
   - Write a clear app description
   - Set up pricing plans

2. **Submit for review**
   - Log in to your Shopify Partner Dashboard
   - Navigate to your app
   - Click "Submit for review"

3. **Respond to feedback**
   - Shopify may request changes before approval
   - Make necessary adjustments and resubmit

4. **Launch your app**
   - Once approved, your app will be available in the Shopify App Store
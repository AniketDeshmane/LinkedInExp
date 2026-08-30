#!/bin/bash

# Define colors
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

echo -e "${BLUE}=== Chrome Web Store OAuth2 Token Generator ===${NC}\n"

echo -e "This script helps you get a refresh token to automate Chrome Web Store deployments.\n"

# 1. Prompt for credentials
read -p "Enter your Google OAuth Client ID: " CLIENT_ID
if [ -z "$CLIENT_ID" ]; then
    echo -e "${RED}Client ID cannot be empty.${NC}"
    exit 1
fi

read -p "Enter your Google OAuth Client Secret: " CLIENT_SECRET
if [ -z "$CLIENT_SECRET" ]; then
    echo -e "${RED}Client Secret cannot be empty.${NC}"
    exit 1
fi

# 2. Generate authorization URL
# Using http://127.0.0.1 for desktop app flow
AUTH_URL="https://accounts.google.com/o/oauth2/auth?response_type=code&scope=https://www.googleapis.com/auth/chromewebstore&client_id=${CLIENT_ID}&redirect_uri=http://127.0.0.1"

echo -e "\n${YELLOW}Step 1: Open the following URL in your browser and authorize the app:${NC}"
echo -e "\n${GREEN}${AUTH_URL}${NC}\n"

echo -e "After you authorize, the browser will redirect to a URL that looks like this:"
echo -e "http://127.0.0.1/?code=${GREEN}4/xxxx_your_auth_code_xxxx${NC}&scope=...\n"

echo -e "Copy the value of the 'code' parameter (everything after 'code=' up to the first '&').\n"

# 3. Prompt for authorization code
read -p "Enter the authorization code: " AUTH_CODE
if [ -z "$AUTH_CODE" ]; then
    echo -e "${RED}Authorization code cannot be empty.${NC}"
    exit 1
fi

# 4. Exchange code for tokens
echo -e "\n${YELLOW}Step 2: Exchanging code for tokens...${NC}"

# Using --data-urlencode is safer for auth codes which may contain special characters
RESPONSE=$(curl -s "https://oauth2.googleapis.com/token" \
  --data-urlencode "client_id=${CLIENT_ID}" \
  --data-urlencode "client_secret=${CLIENT_SECRET}" \
  --data-urlencode "code=${AUTH_CODE}" \
  --data-urlencode "grant_type=authorization_code" \
  --data-urlencode "redirect_uri=http://127.0.0.1")

# 5. Extract refresh token
REFRESH_TOKEN=$(echo "$RESPONSE" | grep -o '"refresh_token": *"[^"]*' | grep -o '[^"]*$')

if [ -z "$REFRESH_TOKEN" ] || [ "$REFRESH_TOKEN" == "null" ]; then
    echo -e "\n${RED}Failed to get refresh token. Response from server:${NC}"
    echo "$RESPONSE"
    exit 1
fi

echo -e "\n${GREEN}Success! Here is your refresh token:${NC}\n"
echo -e "${BLUE}${REFRESH_TOKEN}${NC}\n"

# 6. Final Instructions
echo -e "${YELLOW}Next Steps:${NC}"
echo -e "Add this token as a GitHub Repository Secret named ${GREEN}CWS_REFRESH_TOKEN${NC}."
echo -e "You will also need to add these secrets:"
echo -e "- ${GREEN}CWS_CLIENT_ID${NC} (the Client ID you just entered)"
echo -e "- ${GREEN}CWS_CLIENT_SECRET${NC} (the Client Secret you just entered)"
echo -e "- ${GREEN}CWS_EXTENSION_ID${NC} (your Chrome Extension ID from the CWS developer dashboard)"

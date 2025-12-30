#!/bin/bash
# Push script for VIDEO-CALL repository
# Run this script to push to GitHub

echo "Pushing VIDEO-CALL to GitHub..."
echo "Repository: https://github.com/furkanbrgl/VIDEO-CALL.git"
echo ""
echo "If authentication is required:"
echo "  - Username: furkanbrgl"
echo "  - Password: Use a Personal Access Token (not your GitHub password)"
echo "  - Create token at: https://github.com/settings/tokens"
echo ""

git push -u origin main

if [ $? -eq 0 ]; then
    echo ""
    echo "✅ Successfully pushed to GitHub!"
    echo "View your repository at: https://github.com/furkanbrgl/VIDEO-CALL"
else
    echo ""
    echo "❌ Push failed. Please check authentication."
    echo "See PUSH_INSTRUCTIONS.md for detailed instructions."
fi

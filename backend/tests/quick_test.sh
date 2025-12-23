#!/bin/bash

# Script de test rapide pour l'API JEB Incubator
# Usage: ./quick_test.sh

BASE_URL="http://localhost:9000"

echo "🧪 Test rapide de l'API JEB Incubator"
echo "📡 URL: $BASE_URL"
echo ""

# Test de base
echo "🏠 Test de l'API racine:"
curl -s "$BASE_URL/" | jq '.' 2>/dev/null || curl -s "$BASE_URL/"
echo ""

echo "📊 Statistiques de la base:"
curl -s "$BASE_URL/stats" | jq '.' 2>/dev/null || curl -s "$BASE_URL/stats"
echo ""

# Tests des endpoints principaux
echo "👥 Premiers utilisateurs:"
curl -s "$BASE_URL/users?limit=2" | jq '.[0:2]' 2>/dev/null || curl -s "$BASE_URL/users?limit=2"
echo ""

echo "🚀 Premières startups:"
curl -s "$BASE_URL/startups?limit=2" | jq '.[0:2]' 2>/dev/null || curl -s "$BASE_URL/startups?limit=2"
echo ""

echo "💰 Premiers investisseurs:"
curl -s "$BASE_URL/investors?limit=2" | jq '.[0:2]' 2>/dev/null || curl -s "$BASE_URL/investors?limit=2"
echo ""

echo "📰 Dernières actualités:"
curl -s "$BASE_URL/news?limit=2" | jq '.[0:2]' 2>/dev/null || curl -s "$BASE_URL/news?limit=2"
echo ""

echo "📅 Prochains événements:"
curl -s "$BASE_URL/events?limit=2" | jq '.[0:2]' 2>/dev/null || curl -s "$BASE_URL/events?limit=2"
echo ""

echo "✅ Test rapide terminé!"

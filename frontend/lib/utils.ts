import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Extrait la première phrase d'un texte, en tenant compte du markdown
 * @param text Le texte d'origine
 * @param maxLength Longueur maximale (par défaut 150 caractères)
 * @returns La première phrase tronquée si nécessaire
 */
export function getFirstSentence(text: string | undefined, maxLength: number = 150): string {
  if (!text) return "";
  
  // Nettoyer le markdown basique
  const cleanText = text
    .replace(/[#*_`]/g, '') // Supprimer les marqueurs markdown
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1') // Convertir les liens en texte simple
    .trim();
  
  // Trouver la première phrase (se termine par . ! ? ou saut de ligne)
  const sentenceMatch = cleanText.match(/^[^.!?\n]+[.!?]/);
  let firstSentence = sentenceMatch ? sentenceMatch[0] : cleanText.split('\n')[0];
  
  // Tronquer si trop long
  if (firstSentence.length > maxLength) {
    firstSentence = firstSentence.substring(0, maxLength).replace(/\s+\S*$/, '') + '...';
  }
  
  return firstSentence;
}

/**
 * Formate une URL pour s'assurer qu'elle commence par http:// ou https://
 * @param url L'URL à formater
 * @returns L'URL formatée avec le protocole
 */
export function formatUrl(url: string | undefined): string {
  if (!url) return '';
  
  if (url.startsWith('http://') || url.startsWith('https://')) {
    return url;
  }
  
  return `https://${url}`;
}

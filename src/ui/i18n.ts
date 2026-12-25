import { createContext, useContext } from 'react'
import type { Text } from '../core/fit.ts'

export type Lang = 'de' | 'en'
export const LangContext = createContext<Lang>('en')
/** Returns a function that picks the current language: tr('Rad', 'Bike') or tr(text). */
export function useTr() {
  const lang = useContext(LangContext)
  return (a: string | Text, en?: string) => (typeof a === 'string' ? (lang === 'de' ? a : (en ?? a)) : a[lang])
}

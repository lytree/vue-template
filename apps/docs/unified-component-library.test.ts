import { describe, expect, it } from 'vitest'
import { links } from './catalog'
import { integrationDocs, integrationDocFor, normalizeComponentHash } from './integration-docs'
import { componentDocHref } from './component-docs'
import { mobileFunctions, mobilePlatformHref } from '../../templates/native-components/mobile-catalog'
describe('unified component library',()=>{
 it('removes separate platform and third-party top entries',()=>{
  expect(links.components).toBe('组件库')
  expect('integrations' in links).toBe(false);expect('native' in links).toBe(false)
 })
 it('preserves unique docs within Web and native categories',()=>{
  expect(integrationDocs).toHaveLength(9)
  expect(integrationDocs.every(d=>integrationDocFor(d.slug)===d&&componentDocHref(d).startsWith('#components/third-party/'))).toBe(true)
  const links=[...integrationDocs.map(componentDocHref),...mobileFunctions.map(f=>mobilePlatformHref(f,'Android')),...mobileFunctions.map(f=>mobilePlatformHref(f,'iOS'))]
  expect(new Set(links).size).toBe(173)
 })
 it('canonicalizes legacy links without breaking current pages',()=>{
  expect(normalizeComponentHash('#integrations')).toBe('#components/third-party')
  expect(normalizeComponentHash('#native')).toBe('#components/lab')
  expect(normalizeComponentHash('#native/mobile/stepper','ios')).toBe('#components/ios/stepper')
  expect(normalizeComponentHash('#components/form/Input')).toBe('#components/form/Input')
 })
})

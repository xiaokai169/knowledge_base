import type { NoteType } from './note'

export interface AIConfig {
  baseUrl: string
  apiKey: string
  model: string
}

/** 返回给渲染层的配置,不包含 apiKey 明文 */
export interface AIPublicConfig {
  configured: boolean
  hasKey: boolean
  baseUrl: string
  model: string
}

export interface AIOrganizeInput {
  content: string
  existingTitles: string[]
}

export interface AIOrganizedNote {
  title: string
  type: NoteType
  tags: string[]
  group: string
  source: string
  value: string
  body: string
  relations: string[]
}

export interface AIResult {
  ok: boolean
  message?: string
  data?: AIOrganizedNote
}

export interface AITitleResult {
  ok: boolean
  title?: string
  message?: string
}

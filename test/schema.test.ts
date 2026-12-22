import { expectTypeOf, it } from 'vitest'
import type { z } from 'zod'
import type { schema } from '../src/schema'
import type { NuxtIconRuntimeOptions } from '../src/schema-types'

type SchemaOptions = z.output<typeof schema>

// Checked by `pnpm typecheck`: keeps the documented types in sync with the schema.
it('declares the runtime options in the schema', () => {
  // A function has no JSON Schema representation
  expectTypeOf<keyof SchemaOptions>().toEqualTypeOf<Exclude<keyof NuxtIconRuntimeOptions, 'customize'>>()
  expectTypeOf<SchemaOptions>().toExtend<Partial<NuxtIconRuntimeOptions>>()
})

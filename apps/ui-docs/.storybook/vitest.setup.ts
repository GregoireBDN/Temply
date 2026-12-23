import { setProjectAnnotations } from '@storybook/react-vite'
import { beforeAll, expect } from 'vitest'
import { page } from 'vitest/browser'
import * as projectAnnotations from './preview'

const NARROWEST_PHONE = { width: 320, height: 640 }

/** Every story, once played, fits the narrowest phone. */
const fitsPhone = {
  afterEach: async () => {
    await page.viewport(NARROWEST_PHONE.width, NARROWEST_PHONE.height)
    expect(
      document.documentElement.scrollWidth,
      'width of the story on a 320px screen',
    ).toBeLessThanOrEqual(NARROWEST_PHONE.width)
  },
}

const project = setProjectAnnotations([projectAnnotations.default, fitsPhone])

beforeAll(project.beforeAll)

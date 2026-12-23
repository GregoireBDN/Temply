import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, screen, waitFor, within } from 'storybook/test'

import { Button } from './button'
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from './sheet'

const meta = {
  title: 'Overlays/Sheet',
  component: Sheet,
  tags: ['autodocs'],
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'Side panel ("drawer") built on Radix `Dialog`. Slide-in from `top`, `right`, `bottom`, or `left` via `side` on `SheetContent`. On a phone, prefer `bottom`: the finger slides it down to close it.',
      },
    },
  },
} satisfies Meta<typeof Sheet>

export default meta
type Story = StoryObj<typeof meta>

export const Right: Story = {
  render: () => (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="secondary" outline>Right Sheet</Button>
      </SheetTrigger>
      <SheetContent side="right">
        <SheetHeader>
          <SheetTitle>Sheet Title</SheetTitle>
          <SheetDescription>This is a sheet sliding from the right.</SheetDescription>
        </SheetHeader>
        <div className="p-4">
          <p className="text-sm text-muted-foreground">
            Sheet content goes here. You can put forms, navigation, or any content.
          </p>
        </div>
        <SheetFooter>
          <Button fullWidth>Save</Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  ),
}

export const Left: Story = {
  render: () => (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="secondary" outline>Left Sheet</Button>
      </SheetTrigger>
      <SheetContent side="left">
        <SheetHeader>
          <SheetTitle>Navigation</SheetTitle>
          <SheetDescription>Browse sections.</SheetDescription>
        </SheetHeader>
        <div className="space-y-2 p-4">
          <Button ghost fullWidth className="justify-start">Home</Button>
          <Button ghost fullWidth className="justify-start">Settings</Button>
          <Button ghost fullWidth className="justify-start">Profile</Button>
        </div>
      </SheetContent>
    </Sheet>
  ),
}

function BottomSheet({ rows = 3 }: { rows?: number }) {
  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button>Trier</Button>
      </SheetTrigger>
      <SheetContent side="bottom">
        <SheetHeader>
          <SheetTitle>Trier par</SheetTitle>
        </SheetHeader>
        <SheetBody>
          <ul className="divide-y divide-border">
            {Array.from({ length: rows }, (_, index) => (
              <li key={index} className="flex min-h-12 items-center">
                Choix {index + 1}
              </li>
            ))}
          </ul>
        </SheetBody>
      </SheetContent>
    </Sheet>
  )
}

async function openBottomSheet(canvasElement: HTMLElement) {
  within(canvasElement).getByRole('button', { name: 'Trier' }).click()
  const sheet = await screen.findByRole('dialog', { name: 'Trier par' })
  // Slid in: from here its place is the one it rests at.
  await Promise.all(sheet.getAnimations().map((motion) => motion.finished))
  return sheet
}

/** Slides the sheet's title by `distance` px, held still before letting go. */
async function drag(sheet: HTMLElement, distance: number) {
  const title = within(sheet).getByText('Trier par')
  const from = title.getBoundingClientRect().top
  // A made-up pointer cannot be captured.
  sheet.setPointerCapture = () => undefined
  const send = (type: string, y: number) =>
    title.dispatchEvent(
      new PointerEvent(type, { bubbles: true, pointerId: 1, clientY: y }),
    )
  send('pointerdown', from)
  send('pointermove', from + 10)
  send('pointermove', from + distance)
  await new Promise((resolve) => setTimeout(resolve, 120))
  const { transform } = getComputedStyle(sheet)
  send('pointerup', from + distance)
  return transform
}

export const Bottom: Story = {
  render: () => <BottomSheet />,
  play: async ({ canvasElement, step }) => {
    const sheet = await openBottomSheet(canvasElement)

    await step('A short drag follows the finger, then springs back', async () => {
      const held = await drag(sheet, 30)
      await expect(held).not.toBe('none')
      // A busy machine may draw no frame for a while: longer than the spring.
      await waitFor(
        () => expect(getComputedStyle(sheet).transform).toBe('none'),
        { timeout: 5000 },
      )
      await expect(sheet).toBeVisible()
    })
    await step('A long drag closes it', async () => {
      await drag(sheet, 200)
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    })
  },
}

export const BottomLongContent: Story = {
  parameters: {
    docs: {
      description: {
        story: '`SheetBody` scrolls; the title and the grabber stay in place.',
      },
    },
  },
  render: () => <BottomSheet rows={40} />,
  play: async ({ canvasElement, userEvent }) => {
    const sheet = await openBottomSheet(canvasElement)
    await expect(sheet.getBoundingClientRect().top).toBeGreaterThan(0)
    const body = sheet.querySelector('[data-slot=sheet-body]')!
    await expect(body.scrollHeight).toBeGreaterThan(body.clientHeight)
    await userEvent.click(within(sheet).getByRole('button', { name: 'Fermer' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  },
}

export const OpenCloseInteraction: Story = {
  render: () => (
    <Sheet>
      <SheetTrigger asChild>
        <Button>Open sheet</Button>
      </SheetTrigger>
      <SheetContent side="right">
        <SheetHeader>
          <SheetTitle>Side panel</SheetTitle>
          <SheetDescription>Press Escape to close.</SheetDescription>
        </SheetHeader>
      </SheetContent>
    </Sheet>
  ),
  play: async ({ canvasElement, userEvent, step }) => {
    const canvas = within(canvasElement)
    await step('Open the sheet', async () => {
      await userEvent.click(canvas.getByRole('button', { name: /open sheet/i }))
      await expect(await screen.findByText(/side panel/i)).toBeVisible()
    })
    await step('Escape closes the sheet', async () => {
      await userEvent.keyboard('{Escape}')
      await expect(screen.queryByText(/side panel/i)).toBeNull()
    })
  },
}

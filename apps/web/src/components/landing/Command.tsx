import { Button } from '@temply/ui'
import { CheckIcon, CopyIcon } from 'lucide-react'
import { useState } from 'react'

export const REPOSITORY = 'https://github.com/GregoireBDN/Temply'
const COPIED_MS = 2000

/** The lines that create an app, and the button that copies them. */
export function Command({ name }: { name: string }) {
  const [copied, setCopied] = useState(false)
  const lines = [
    `git clone ${REPOSITORY}`,
    'cd Temply',
    `pnpm create-app "${name}"`,
  ]

  async function copy() {
    try {
      await navigator.clipboard.writeText(lines.join('\n'))
      setCopied(true)
      setTimeout(() => setCopied(false), COPIED_MS)
    } catch {
      setCopied(false) // The lines stay selectable.
    }
  }

  return (
    <div className="bg-foreground text-background flex items-center gap-3 rounded-lg py-2 pr-2 pl-4 w-full sm:w-[600px]">
      <code className="min-w-0 flex-1 font-mono text-[14px] leading-6 sm:text-[15px]">
        <span className="hidden truncate opacity-70 sm:block">{lines[0]}</span>
        <span className="block truncate">{lines[2]}</span>
      </code>
      <Button
        size="xl"
        onClick={copy}
        aria-label={copied ? 'Copié' : 'Copier la commande'}
        iconStart={copied ? <CheckIcon /> : <CopyIcon />}
        className="h-11 text-[16px] max-sm:w-11 max-sm:gap-0 max-sm:p-0 [&_svg]:size-4"
      >
        <span className="max-sm:hidden">{copied ? 'Copié' : 'Copier'}</span>
      </Button>
    </div>
  )
}

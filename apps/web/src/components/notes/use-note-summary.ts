import { noteControllerSummary } from '@temply/api-client'
import type { NoteSummaryDto } from '@temply/api-client'
import { useCallback, useEffect, useState } from 'react'

/** The figures about the notes, counted on the clock of this device. */
export function useNoteSummary() {
  const [summary, setSummary] = useState<NoteSummaryDto>()
  const [failed, setFailed] = useState(false)

  const reload = useCallback(async () => {
    const { timeZone } = Intl.DateTimeFormat().resolvedOptions()
    const { data } = await noteControllerSummary({
      query: { timeZone },
      throwOnError: false,
    })
    if (data) setSummary(data)
    setFailed(!data)
  }, [])
  useEffect(() => void reload(), [reload])

  return { summary, failed, reload }
}

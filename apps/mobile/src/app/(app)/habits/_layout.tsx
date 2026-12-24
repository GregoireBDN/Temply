import { TabStack } from '@/components/tab-stack'
import { HabitsProvider } from '@/components/habits/habits-provider'

export default function HabitsLayout() {
  return (
    <HabitsProvider>
      <TabStack title="Habitudes" sheets={['write']} />
    </HabitsProvider>
  )
}

import { TabStack } from '@/components/tab-stack'

export default function HomeLayout() {
  return (
    <TabStack
      title="Accueil"
      screens={{ 'confirm-email': 'Confirmer votre email' }}
    />
  )
}

import { Button, Sheet } from '@temply/ui-native'
import { useRouter } from 'expo-router'

export default function ExampleSheet() {
  const router = useRouter()
  return (
    <Sheet
      title="Un panneau"
      description="Il prend la hauteur de son contenu et se ferme d’un glissement vers le bas."
    >
      <Button onPress={() => router.back()}>Fermer</Button>
    </Sheet>
  )
}

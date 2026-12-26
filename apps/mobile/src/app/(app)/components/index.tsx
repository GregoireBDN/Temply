import {
  BarChart,
  Button,
  Card,
  CheckRow,
  EmptyState,
  Line,
  LineAction,
  List,
  ListRow,
  Notice,
  Screen,
  Segmented,
  Skeleton,
  SkeletonList,
  SwipeRow,
  Switch,
  Text,
  TextField,
  TimeRow,
  space,
} from '@temply/ui-native'
import { useRouter } from 'expo-router'
import { useState } from 'react'
import { View } from 'react-native'

const VIEWS = [
  { value: 'day', label: 'Jour' },
  { value: 'week', label: 'Semaine' },
  { value: 'month', label: 'Mois' },
] as const

const WORK_MS = 900
const work = (result: boolean) =>
  new Promise<boolean>((resolve) => setTimeout(() => resolve(result), WORK_MS))

/** Every native component, to feel and redesign them. Remove it from your app. */
export default function ComponentsScreen() {
  const router = useRouter()
  const [view, setView] = useState<(typeof VIEWS)[number]['value']>('day')
  const [on, setOn] = useState(true)
  const [minute, setMinute] = useState(480)
  const [ticked, setTicked] = useState(false)
  return (
    <Screen>
      <View style={{ gap: space.md }}>
        <Text variant="heading">Boutons</Text>
        <Button onPress={() => undefined}>Principal</Button>
        <Button variant="secondary" onPress={() => work(true)}>
          Qui réussit
        </Button>
        <Button variant="secondary" onPress={() => work(false)}>
          Qui échoue
        </Button>
        <Button variant="destructive" onPress={() => undefined}>
          Destructif
        </Button>
        <Button variant="ink" onPress={() => undefined}>
          Sur une bande de couleur
        </Button>
        <Button disabled onPress={() => undefined}>
          Désactivé
        </Button>
      </View>
      <View style={{ gap: space.md }}>
        <Text variant="heading">Choix</Text>
        <Segmented
          label="Période"
          options={VIEWS}
          value={view}
          onChange={setView}
        />
        <List>
          <ListRow
            label="Interrupteur"
            trailing={
              <Switch label="Interrupteur" value={on} onValueChange={setOn} />
            }
          />
          <TimeRow label="Une heure" minute={minute} onChange={setMinute} />
          <ListRow label="Une valeur" value="Un texte très long à droite" />
          <ListRow label="Une action" onPress={() => undefined} />
          <SwipeRow action="Effacer" onAction={() => undefined}>
            <CheckRow
              label="Une ligne à cocher"
              note="Glissez-la vers la gauche"
              checked={ticked}
              onChange={setTicked}
            />
          </SwipeRow>
        </List>
      </View>
      <View style={{ gap: space.md }}>
        <Text variant="heading">Surfaces</Text>
        <List title="Des lignes">
          <Line
            label="Nom"
            action={
              <LineAction onPress={() => work(true)}>Modifier</LineAction>
            }
          >
            Camille
          </Line>
          <Line label="Email vérifié">camille@example.com</Line>
        </List>
        <Card>
          <Text variant="label">Une carte</Text>
          <Text tone="muted">Elle regroupe ce qui va ensemble.</Text>
        </Card>
        <Card>
          <Text variant="label">Un graphique</Text>
          <BarChart
            bars={[
              { label: 'Hier', value: 4 },
              { label: 'Auj.', value: 7, state: 'current' },
              { label: 'Demain', value: 0, state: 'ahead' },
            ]}
          />
        </Card>
        <Button
          variant="secondary"
          onPress={() => router.push('/components/sheet')}
        >
          Ouvrir un panneau
        </Button>
      </View>
      <View style={{ gap: space.md }}>
        <Text variant="heading">Attente</Text>
        <SkeletonList />
        <Card>
          <Skeleton width="60%" height={space.xl} />
          <Skeleton />
          <Skeleton width="80%" />
        </Card>
        <EmptyState
          title="Rien pour l’instant"
          description="Ce que vous ajoutez s’affichera ici."
        />
      </View>
      <View style={{ gap: space.md }}>
        <Text variant="heading">Champs</Text>
        <TextField label="Nom" placeholder="Camille" />
        <TextField label="Email" error="Cet email n’est pas valide." />
      </View>
      <View style={{ gap: space.md }}>
        <Text variant="heading">Messages</Text>
        <Notice>Une information.</Notice>
        <Notice tone="success">C’est enregistré.</Notice>
        <Notice tone="warning">Attention à ceci.</Notice>
        <Notice tone="error">Quelque chose a échoué.</Notice>
      </View>
    </Screen>
  )
}

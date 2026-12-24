import type { NoteSummaryDto } from '@temply/api-client'
import {
  BarChart,
  Button,
  Card,
  EmptyState,
  SkeletonList,
  Text,
  space,
} from '@temply/ui-native'
import { useRouter } from 'expo-router'
import { StyleSheet, View } from 'react-native'
import { useNoteSummary } from '@/lib/notes'

const DAYS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim']

/** Against last week up to the same hour: an unfinished week is not « less ». */
function compared(now: number, before: number) {
  if (now === before) return 'Autant que la semaine dernière'
  const gap = Math.abs(now - before)
  return `${gap} de ${now > before ? 'plus' : 'moins'} que la semaine dernière`
}

/** The example of a dashboard: one figure, its days, then what is left. */
export function NoteDashboard() {
  const router = useRouter()
  const { summary, failed, reload } = useNoteSummary()
  if (failed && !summary)
    return (
      <EmptyState
        title="Notes indisponibles"
        action={<Button onPress={() => void reload()}>Réessayer</Button>}
      />
    )
  if (!summary) return <SkeletonList rows={5} />
  if (summary.open + summary.done === 0)
    return (
      <EmptyState
        title="Aucune note"
        action={
          <Button onPress={() => router.navigate('/notes')}>
            Écrire une note
          </Button>
        }
      />
    )
  return (
    <View style={styles.cards}>
      <Week summary={summary} />
      <View style={styles.tiles}>
        <Tile value={summary.open} label="à faire" />
        <Tile
          value={summary.waiting}
          label={
            summary.waiting > 1
              ? 'attendent depuis une semaine'
              : 'attend depuis une semaine'
          }
        />
      </View>
    </View>
  )
}

function Week({
  summary: { week, today, lastWeek },
}: {
  summary: NoteSummaryDto
}) {
  const total = week.reduce((sum, day) => sum + day, 0)
  return (
    <Card>
      <Text variant="label" tone="muted">
        Notes faites cette semaine
      </Text>
      <Text variant="figure">{total}</Text>
      <Text variant="label">{compared(total, lastWeek)}</Text>
      <View style={styles.chart}>
        <BarChart
          bars={DAYS.map((label, day) => ({
            label: day === today ? 'Auj.' : label,
            value: week[day] ?? 0,
            state:
              day === today ? 'current' : day > today ? 'ahead' : undefined,
          }))}
        />
      </View>
    </Card>
  )
}

function Tile({ value, label }: { value: number; label: string }) {
  const router = useRouter()
  return (
    <View style={styles.tile}>
      <Card onPress={() => router.navigate('/notes')}>
        <Text variant="title">{value}</Text>
        <Text variant="label" tone="muted">
          {label}
        </Text>
      </Card>
    </View>
  )
}

const styles = StyleSheet.create({
  cards: { gap: space.md },
  tiles: { flexDirection: 'row', gap: space.md },
  tile: { flex: 1 },
  chart: { marginTop: space.md },
})

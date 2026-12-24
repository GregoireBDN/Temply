import { useState } from 'react'
import type { ReactElement } from 'react'
import { RefreshControl, SectionList, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { corner, space, useTheme } from '../theme'
import { Text } from './text'

export interface RowListProps<T extends { id: string }> {
  /** One card each, under its title. Rows without a title: one section. */
  sections: readonly { title?: string; rows: readonly T[] }[]
  renderRow: (row: T) => ReactElement
  /** Above the rows, and scrolls with them. */
  header?: ReactElement
  /** In place of the rows: loading, empty or failed. */
  empty?: ReactElement
  /** Pulled down by the user. */
  onRefresh: () => Promise<unknown>
  /** Near the last row: read what follows. */
  onEnd: () => void
}

/**
 * A whole screen of rows, for a list that can be long: only what is seen is
 * drawn. For a few settings, use `List`.
 */
export function RowList<T extends { id: string }>({
  sections,
  renderRow,
  header,
  empty,
  onRefresh,
  onEnd,
}: RowListProps<T>) {
  const { colors } = useTheme()
  const insets = useSafeAreaInsets()
  const [refreshing, setRefreshing] = useState(false)

  async function refresh() {
    setRefreshing(true)
    await onRefresh()
    setRefreshing(false)
  }

  return (
    <SectionList
      sections={sections.map(({ title, rows }) => ({ title, data: rows }))}
      keyExtractor={({ id }) => id}
      renderSectionHeader={({ section: { title } }) =>
        title ? (
          <Text
            variant="label"
            tone="muted"
            accessibilityRole="header"
            style={styles.title}
          >
            {title}
          </Text>
        ) : null
      }
      renderSectionFooter={() => <View style={styles.between} />}
      stickySectionHeadersEnabled={false}
      renderItem={({ item, index, section }) => (
        <View
          style={[
            styles.row,
            { backgroundColor: colors.card },
            index === 0 && styles.first,
            index === section.data.length - 1 && styles.last,
          ]}
        >
          {renderRow(item)}
        </View>
      )}
      ListHeaderComponent={header}
      ListHeaderComponentStyle={styles.header}
      ListEmptyComponent={empty}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => void refresh()}
          tintColor={colors.mutedForeground}
        />
      }
      onEndReached={onEnd}
      contentInsetAdjustmentBehavior="automatic"
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={[
        styles.content,
        { paddingBottom: insets.bottom + space.xl },
      ]}
    />
  )
}

const styles = StyleSheet.create({
  content: { padding: space.lg, flexGrow: 1 },
  header: { marginBottom: space.lg },
  row: { overflow: 'hidden' },
  first: {
    borderTopLeftRadius: corner.card,
    borderTopRightRadius: corner.card,
    borderCurve: 'continuous',
  },
  last: {
    borderBottomLeftRadius: corner.card,
    borderBottomRightRadius: corner.card,
    borderCurve: 'continuous',
  },
  title: { marginBottom: space.sm, marginLeft: space.xs },
  between: { height: space.xl },
})

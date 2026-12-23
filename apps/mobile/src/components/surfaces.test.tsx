import { Card, SkeletonList, Text } from '@temply/ui-native'
import { fireEvent, render, screen } from '@testing-library/react-native'
import * as Haptics from 'expo-haptics'
import { AccessibilityInfo, Animated } from 'react-native'

beforeEach(() => jest.clearAllMocks())
afterEach(() => jest.restoreAllMocks())

describe('Card', () => {
  it('is one target that vibrates when it leads somewhere', async () => {
    const onPress = jest.fn()
    await render(
      <Card onPress={onPress}>
        <Text>Ouvrir</Text>
      </Card>,
    )
    await fireEvent.press(screen.getByRole('button', { name: 'Ouvrir' }))
    expect(onPress).toHaveBeenCalledTimes(1)
    expect(Haptics.impactAsync).toHaveBeenCalledTimes(1)
  })

  it('is not a button otherwise', async () => {
    await render(
      <Card>
        <Text>Lire</Text>
      </Card>,
    )
    expect(screen.queryByRole('button')).toBeNull()
  })
})

describe('SkeletonList', () => {
  it('says it is loading, once', async () => {
    await render(<SkeletonList rows={4} />)
    expect(
      screen.getAllByRole('progressbar', { name: 'Chargement' }),
    ).toHaveLength(1)
  })

  it('stops moving when the user asked for less motion', async () => {
    jest
      .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
      .mockResolvedValue(true)
    const stop = jest.fn()
    const loop = jest
      .spyOn(Animated, 'loop')
      .mockReturnValue({ start: jest.fn(), stop, reset: jest.fn() })
    await render(<SkeletonList rows={1} />)
    expect(loop).toHaveBeenCalled()
    expect(stop).toHaveBeenCalledTimes(loop.mock.calls.length)
  })
})

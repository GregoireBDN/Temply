import { Button, Segmented, setHapticsEnabled } from '@temply/ui-native'
import { act, fireEvent, render, screen } from '@testing-library/react-native'
import * as Haptics from 'expo-haptics'

const { NotificationFeedbackType } = Haptics

beforeEach(() => {
  jest.clearAllMocks()
  setHapticsEnabled(true)
})

describe('Button', () => {
  it('vibrates when pressed', async () => {
    const onPress = jest.fn()
    await render(<Button onPress={onPress}>Valider</Button>)
    await fireEvent.press(screen.getByRole('button', { name: 'Valider' }))
    expect(onPress).toHaveBeenCalledTimes(1)
    expect(Haptics.impactAsync).toHaveBeenCalledTimes(1)
  })

  it.each([
    [true, NotificationFeedbackType.Success],
    [false, NotificationFeedbackType.Error],
  ])(
    'tells the result %s apart, and ignores a second press meanwhile',
    async (result, feedback) => {
      let finish: (value: boolean) => void = () => undefined
      const onPress = jest.fn(
        () => new Promise<boolean>((resolve) => (finish = resolve)),
      )
      await render(<Button onPress={onPress}>Envoyer</Button>)
      const button = screen.getByRole('button', { name: 'Envoyer' })
      await fireEvent.press(button)
      await fireEvent.press(button)
      expect(onPress).toHaveBeenCalledTimes(1)
      expect(Haptics.notificationAsync).not.toHaveBeenCalled()

      await act(async () => finish(result))
      expect(Haptics.notificationAsync).toHaveBeenCalledWith(feedback)
    },
  )

  it('stays silent when the user turned vibrations off', async () => {
    setHapticsEnabled(false)
    await render(<Button onPress={async () => true}>Valider</Button>)
    await fireEvent.press(screen.getByRole('button', { name: 'Valider' }))
    expect(Haptics.impactAsync).not.toHaveBeenCalled()
    expect(Haptics.notificationAsync).not.toHaveBeenCalled()
  })
})

describe('Segmented', () => {
  it('changes and vibrates only for another choice', async () => {
    const onChange = jest.fn()
    const options = [
      { value: 'a', label: 'A' },
      { value: 'b', label: 'B' },
    ]
    await render(
      <Segmented
        label="Choix"
        options={options}
        value="a"
        onChange={onChange}
      />,
    )
    await fireEvent.press(screen.getByRole('radio', { name: 'A' }))
    expect(Haptics.selectionAsync).not.toHaveBeenCalled()
    await fireEvent.press(screen.getByRole('radio', { name: 'B' }))
    expect(onChange).toHaveBeenCalledWith('b')
    expect(Haptics.selectionAsync).toHaveBeenCalledTimes(1)
  })
})

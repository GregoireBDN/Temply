import { CodeField } from '@temply/ui-native'
import { fireEvent, render, screen } from '@testing-library/react-native'

it.each([
  ['a pasted code with spaces', ' 012 345 ', '012345'],
  ['more digits than the code holds', '12345678', '123456'],
  ['letters', '12ab', '12'],
])('keeps only the digits of %s', async (_name, typed, kept) => {
  const onChange = jest.fn()
  await render(<CodeField value="" onChange={onChange} />)
  const field = screen.getByLabelText('Code reçu par email')
  await fireEvent.changeText(field, typed)
  expect(onChange).toHaveBeenCalledWith(kept)
})

it('lets iOS offer the code above the keyboard', async () => {
  await render(<CodeField value="" onChange={jest.fn()} />)
  expect(screen.getByLabelText('Code reçu par email').props).toMatchObject({
    textContentType: 'oneTimeCode',
  })
})

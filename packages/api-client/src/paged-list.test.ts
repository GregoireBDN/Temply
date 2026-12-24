import { expect, it, vi } from 'vitest'
import { PagedList } from './paged-list'
import type { Page, ReadPage } from './paged-list'

interface Row {
  id: string
}
const rows = (from: number, to: number): Row[] =>
  Array.from({ length: to - from }, (_, i) => ({ id: `${from + i}` }))
const reader = (total: number) =>
  vi.fn<ReadPage<Row>>(async ({ offset, limit }) => ({
    items: rows(offset, Math.min(offset + limit, total)),
    total,
  }))

it('reads page after page, then stops at the end', async () => {
  const list = new PagedList<Row>()
  const read = reader(45)
  await list.show(read)
  expect(list.getState().items).toHaveLength(30)
  await list.more()
  expect(list.getState().items).toHaveLength(45)
  await list.more()
  expect(read).toHaveBeenCalledTimes(2)
})

it('keeps every page shown when it reads again', async () => {
  const list = new PagedList<Row>()
  const read = reader(45)
  await list.show(read)
  await list.more()
  await list.reload()
  expect(read).toHaveBeenLastCalledWith({ offset: 0, limit: 45 })
  expect(list.getState().items).toHaveLength(45)
})

it('ignores the late answer of an older search', async () => {
  const list = new PagedList<Row>()
  let answer: (page: Page<Row>) => void = () => undefined
  const slow = list.show(() => new Promise((resolve) => (answer = resolve)))
  await list.show(reader(2))
  answer({ items: rows(10, 11), total: 1 })
  await slow
  expect(list.getState().items).toEqual(rows(0, 2))
})

it('keeps what it shows when a read fails, even by an error', async () => {
  const list = new PagedList<Row>()
  await list.show(reader(2))
  await list.show(() => Promise.reject(new Error('offline')))
  expect(list.getState()).toEqual({
    items: rows(0, 2),
    total: 2,
    failed: true,
    busy: false,
  })
})

it('never shows a row twice when the list moved between two pages', async () => {
  const list = new PagedList<Row>()
  await list.show(async ({ offset }) =>
    offset
      ? { items: rows(29, 32), total: 32 }
      : { items: rows(0, 30), total: 32 },
  )
  await list.more()
  expect(list.getState().items).toEqual(rows(0, 32))
})

it('shows a change at once, then what was really saved', async () => {
  const list = new PagedList<Row & { done?: boolean }>()
  await list.show(reader(2))
  list.change('1', { done: true })
  expect(list.getState().items).toEqual([{ id: '0' }, { id: '1', done: true }])
  await list.reload()
  expect(list.getState().items).toEqual(rows(0, 2))
})

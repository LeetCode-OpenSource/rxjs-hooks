// @vitest-environment jsdom
import React, { StrictMode } from 'react'
import { createRoot, Root } from 'react-dom/client'
import { act } from 'react-dom/test-utils'
import { finalize, map, withLatestFrom } from 'rxjs/operators'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { useEventCallback, useObservable } from '../index'

describe('React 18 StrictMode', () => {
  let container: HTMLDivElement
  let root: Root

  function render(child: React.ReactElement) {
    act(() => root.render(<StrictMode>{child}</StrictMode>))
  }

  beforeEach(() => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
    container = document.createElement('div')
    root = createRoot(container)
  })

  afterEach(() => {
    act(() => root.unmount())
  })

  it('keeps receiving inputs after React replays the subscription and tears down on unmount', () => {
    const teardown = vi.fn()
    function Fixture({ input }: { input: number }) {
      const value = useObservable(
        (_, inputs$) =>
          inputs$.pipe(
            map(([n]) => n * 2),
            finalize(teardown),
          ),
        0,
        [input],
      )
      return <span>{value}</span>
    }

    render(<Fixture input={2} />)
    expect(teardown).toHaveBeenCalledTimes(1)
    expect(container.textContent).toBe('4')
    render(<Fixture input={3} />)
    expect(container.textContent).toBe('6')
    act(() => root.render(null))
    expect(teardown).toHaveBeenCalledTimes(2)
  })

  it('handles each event once with the latest state and inputs', () => {
    function Fixture({ step }: { step: number }) {
      const [increment, count] = useEventCallback<void, number, number[]>(
        (events$, state$, inputs$) =>
          events$.pipe(
            withLatestFrom(state$, inputs$),
            map(([, previous, [n]]) => previous + n),
          ),
        1,
        [step],
      )
      return <button onClick={increment}>{count}</button>
    }

    render(<Fixture step={2} />)
    const button = container.querySelector('button')!
    act(() => button.click())
    expect(button.textContent).toBe('3')
    render(<Fixture step={4} />)
    act(() => button.click())
    expect(button.textContent).toBe('7')
  })
})

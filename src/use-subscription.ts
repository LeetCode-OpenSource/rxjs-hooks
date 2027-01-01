import { useEffect } from 'react'
import { BehaviorSubject, Observable, Subject } from 'rxjs'
import { tap } from 'rxjs/operators'
import useConstant from 'use-constant'
import { useSyncExternalStore } from 'use-sync-external-store/shim'

export function useSubscription<State, Inputs extends readonly unknown[], Event = never>(
  initialState: State,
  inputs: Inputs | undefined,
  factory: (state$: Observable<State>, inputs$: Observable<Inputs>, events$: Observable<Event>) => Observable<State>,
): readonly [(event: Event) => void, State] {
  const store = useConstant(() => {
    // React can resubscribe to the same store after cleanup. Keep the snapshot,
    // but give each subscription its own subjects so it never sees a completed one.
    let snapshot = initialState
    let latestInputs = inputs
    let active: { inputs$: BehaviorSubject<Inputs>; events$: Subject<Event> } | undefined

    return {
      getSnapshot: () => snapshot,
      eventCallback(event: Event) {
        active?.events$.next(event)
      },
      setInputs(next: Inputs) {
        latestInputs = next
        active?.inputs$.next(next)
      },
      subscribe(notify: () => void) {
        const state$ = new BehaviorSubject(snapshot)
        const inputs$ = new BehaviorSubject(latestInputs!)
        const events$ = new Subject<Event>()
        active = { inputs$, events$ }
        const subscription = factory(state$, inputs$, events$)
          .pipe(
            tap((value) => {
              snapshot = value
              state$.next(value)
            }),
          )
          .subscribe(notify)
        return () => {
          active = undefined
          subscription.unsubscribe()
          state$.complete()
          inputs$.complete()
          events$.complete()
        }
      },
    }
  })

  useEffect(() => {
    if (inputs) store.setInputs(inputs)
  }, inputs || [])

  const state = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot)
  return [store.eventCallback, state] as const
}

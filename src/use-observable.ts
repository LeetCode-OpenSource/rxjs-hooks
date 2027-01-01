import { Observable } from 'rxjs'

import { RestrictArray } from './type'
import { useSubscription } from './use-subscription'

export type InputFactory<State> = (state$: Observable<State>) => Observable<State>
export type InputFactoryWithInputs<State, Inputs> = (
  state$: Observable<State>,
  inputs$: Observable<RestrictArray<Inputs>>,
) => Observable<State>

export function useObservable<State>(inputFactory: InputFactory<State>): State | null
export function useObservable<State>(inputFactory: InputFactory<State>, initialState: State): State
export function useObservable<State, Inputs>(
  inputFactory: InputFactoryWithInputs<State, Inputs>,
  initialState: State,
  inputs: RestrictArray<Inputs>,
): State
export function useObservable<State, Inputs extends ReadonlyArray<any>>(
  inputFactory: InputFactoryWithInputs<State, Inputs>,
  initialState?: State,
  inputs?: RestrictArray<Inputs>,
): State | null {
  const [, state] = useSubscription(initialState, inputs, (state$, inputs$) =>
    inputs
      ? inputFactory(state$ as Observable<State>, inputs$)
      : (inputFactory as InputFactory<State>)(state$ as Observable<State>),
  )
  return state ?? null
}

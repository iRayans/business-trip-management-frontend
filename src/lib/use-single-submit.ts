import { useRef, type BaseSyntheticEvent } from 'react'

/**
 * Wraps a react-hook-form submit handler so that repeated submit events are
 * ignored until the first one settles. react-hook-form does not block
 * re-entrant submits, and a disabled button only appears after a re-render.
 */
export function useSingleSubmit(
  submit: (event?: BaseSyntheticEvent) => Promise<void>,
) {
  const inFlight = useRef(false)
  return (event: BaseSyntheticEvent) => {
    if (inFlight.current) {
      event.preventDefault()
      return
    }
    inFlight.current = true
    void submit(event).finally(() => {
      inFlight.current = false
    })
  }
}

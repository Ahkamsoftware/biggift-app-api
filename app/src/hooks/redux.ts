import { useSelector, TypedUseSelectorHook } from 'react-redux'
import type { RootState } from '../lib/store'

// Create typed version of useSelector
export const useAppSelector: TypedUseSelectorHook<RootState> = useSelector

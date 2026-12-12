import '@testing-library/jest-dom/vitest'
import { afterEach } from 'vitest'

// Saved TMDB answers and other local data must not leak from one test to the next
afterEach(() => localStorage.clear())

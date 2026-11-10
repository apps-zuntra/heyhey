export function errorMessage(error: unknown): string {
  const message = error instanceof Error ? error.message : (error as { message?: string } | null)?.message;
  return message || 'The server could not complete this request. Please try again.';
}

export function assertResult<T>(result: { data: T; error: { message: string; code?: string } | null }): T {
  if (result.error) {
    if (result.error.code === '23505') throw new Error('This record already exists. Choose a different card link or check for a duplicate entry.');
    if (result.error.code === '42501') throw new Error('You do not have permission to access or change this workspace.');
    if (result.error.code === '42P01' || result.error.code === 'PGRST205' || result.error.code === 'PGRST202') {
      throw new Error('The cloud database upgrade has not been installed. Your local data has not been deleted. Contact the workspace administrator.');
    }
    throw new Error(result.error.message);
  }
  return result.data;
}

/** Edge functions answer failures with `{ error }` JSON; surface that text instead of the SDK's generic non-2xx message. */
export async function assertFunctionResult<T>(result: { data: T | null; error: (Error & { context?: unknown }) | null }): Promise<T> {
  if (result.error) {
    const response = result.error.context;
    if (response instanceof Response) {
      const body = await response.clone().json().catch(() => null) as { error?: string } | null;
      if (body?.error) throw new Error(body.error);
    }
    throw new Error(result.error.message);
  }
  return result.data as T;
}

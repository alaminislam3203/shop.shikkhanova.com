import { cookies } from 'next/headers';
import { LANGUAGE_COOKIE, type Lang } from './language';

export async function getServerLang(): Promise<Lang> {
  const cookieStore = await cookies();
  const value = cookieStore.get(LANGUAGE_COOKIE)?.value;
  return value === 'bn' ? 'bn' : 'en';
}


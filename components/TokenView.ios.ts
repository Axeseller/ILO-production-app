import { requireNativeView } from 'expo';
import type { ViewProps } from 'react-native';

/** An app's name or icon, drawn by iOS: the app itself is never told which app it is. */
export const TokenView = requireNativeView<ViewProps & { item: string; icon: boolean }>('Blocker');

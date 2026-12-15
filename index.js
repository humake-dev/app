/**
 * @format
 */

import { AppRegistry } from 'react-native';
import App from './App';
import { name as appName } from './app.json';
import mobileAds from 'react-native-google-mobile-ads';

mobileAds()
  .initialize()
  .then(status => console.log('[AdMob] initialized', status))
  .catch(e => console.warn('[AdMob] init failed', e));

AppRegistry.registerComponent(appName, () => App);

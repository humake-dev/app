/**
 * Sample React Native App
 * https://github.com/facebook/react-native
 *
 * @format
 */

import React, {useState, useRef, useEffect} from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  Image,
  Animated,
  Easing,
  Dimensions,
  StatusBar,
  Text,
  Platform,
  PermissionsAndroid,
  TouchableWithoutFeedback,
  Alert,
  ActivityIndicator
} from 'react-native';

import { SafeAreaProvider ,SafeAreaView } from 'react-native-safe-area-context';
import {NavigationContainer} from '@react-navigation/native';
import {createStackNavigator} from '@react-navigation/stack';
import 'react-native-gesture-handler';
import {GestureHandlerRootView} from 'react-native-gesture-handler';
import {I18nextProvider} from 'react-i18next';
import HomeScreen from './HomeScreen';
import LoginScreen from './LoginScreen';
import TrainerScreen from './TrainerScreen';
import TrainerDetailScreen from './TrainerDetailScreen';
import AttendanceScreen from './AttendanceScreen';
import PtScreen from './PtScreen';
import CounselScreen from './CounselScreen';
import CounselDetailScreen from './CounselDetailScreen';
import CounselFormScreen from './CounselFormScreen';
import StopScreen from './StopScreen';
import StopDetailScreen from './StopDetailScreen';
import StopFormScreen from './StopFormScreen';
import UserWeightScreen from './UserWeightScreen';
import UserWeightFormScreen from './UserWeightFormScreen';
import UserHeightFormScreen from './UserHeightFormScreen';
import NoticeDetailScreen from './NoticeDetailScreen';
import MessageDetailScreen from './MessageDetailScreen';
import ExerciseScreen from './ExerciseScreen';
import UserScreen from './UserScreen';
import i18n from './i18n/i18n';
import { useTranslation } from 'react-i18next'; 
import {Icon} from 'react-native-elements';
import { UserProvider,useUser } from './src/contexts/UserContext';
import { MessageProvider } from "./src/contexts/MessageContext";
import { NoticeProvider } from "./src/contexts/NoticeContext";
import BarcodeScreen from './BarcodeScreen';
import QRScreen from './QRScreen';
import AsyncStorage from "@react-native-async-storage/async-storage";
import messaging from '@react-native-firebase/messaging';
import { authFetch, fetchUser } from './src/utils/api';
import { initializeProfileDatabaseWithSeed } from './src/database/profileDatabse';
import ProfileScreen from './Profile';

const App = () => {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <I18nextProvider i18n={i18n}>
        <UserProvider>
          <AppContent />
        </UserProvider>
      </I18nextProvider>
    </GestureHandlerRootView>
  );
};

const AppContent = () => {
  const Stack = createStackNavigator();
  const { t } = useTranslation();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);
  const slideAnim = useRef(new Animated.Value(Dimensions.get('window').width)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const [isMenuVisible, setIsMenuVisible] = useState(false);
  const navigation = useRef();

const {
  user,
  setUser,
  useGuest,
  setUseGuest,
  hasCompletedStart,
  setHasCompletedStart,
  isLoggedIn,
  appMode,
  isLoading,
} = useUser();

  const [attendanceTotal, setAttendanceTotal] = useState(0);
  const [reservationTotal, setReservationTotal] = useState(0);
  const [enrollInfo, setEnrollInfo] = useState({});
  const [fcmToken, setFcmToken] = useState(null);
//
useEffect(() => {
  let unsubscribeTokenRefresh;

  const initFCM = async () => {
    try {
      // ✅ iOS 전용 (필수)
      if (Platform.OS === 'ios') {
        await messaging().registerDeviceForRemoteMessages();
        await messaging().requestPermission();
      }

      // ✅ Android 13+ 권한
      if (Platform.OS === 'android') {
        await messaging().requestPermission();
      }

      // ✅ 토큰 획득
      const token = await messaging().getToken();
      setFcmToken(token);

      // ✅ 포그라운드 메시지
      messaging().onMessage(async remoteMessage => {
        Alert.alert(
          remoteMessage.notification?.title ?? '',
          remoteMessage.notification?.body ?? ''
        );
      });

      // ✅ 토큰 갱신 리스너
      unsubscribeTokenRefresh = messaging().onTokenRefresh(token => {
        setFcmToken(token);
      });

    } catch (e) {
      console.log('FCM INIT ERROR:', e);
    }
  };

  initFCM();


  return () => {
    if (unsubscribeTokenRefresh) {
      unsubscribeTokenRefresh();
    }
  };
}, []);

useEffect(() => {
  const initializeApp = async () => {
    try {
      await initializeProfileDatabaseWithSeed();

      console.log('🟢 SQLite 초기화 완료');
    } catch (error) {
      console.error('🔴 SQLite 초기화 실패:', error);
    }
  };

  initializeApp();
}, []);

useEffect(() => {
  loginCheck();
}, []);

//
// 2️⃣ 로그인 + 토큰 둘 다 준비되면 서버 전송
//
useEffect(() => {
  if (!isLoggedIn || !fcmToken) return;

  const sendToken = async () => {
    try {
      await authFetch(`/user-devices`, {
        method: 'POST',
        body: JSON.stringify({
          token: fcmToken,
          os: Platform.OS
        }),
        headers: {
          "Content-Type": "application/json",
        },
      });
    } catch (e) {
      console.log('FCM SEND ERROR:', e);
    }
  };

  sendToken();

}, [isLoggedIn, fcmToken]);

useEffect(() => {
  if (!isLoggedIn) return;

  getPt();
  getEntrance();
  getEnroll();
}, [isLoggedIn]);


  useEffect(() => {
    const updateDimensions = () => {
      if (!isMenuOpen) {
        slideAnim.setValue(Dimensions.get('window').width);
      }
    };

    const subscription = Dimensions.addEventListener('change', updateDimensions);
    return () => subscription.remove();
  }, [isMenuOpen]);

  useEffect(() => {
    if (isMenuOpen) {
      setIsMenuVisible(true);
    } else {
      setIsMenuVisible(false);
    }
  }, [isMenuOpen]);


  // 메뉴가 보이게 될 때 항상 오른쪽에서 0으로 슬라이드 애니메이션
  useEffect(() => {
    if (isMenuVisible && isMenuOpen) {
      slideAnim.setValue(Dimensions.get('window').width); // 오른쪽에서 시작
      Animated.spring(slideAnim, {
        toValue: 0,
        useNativeDriver: true,
        damping: 22,
        mass: 0.8,
        stiffness: 150,
        velocity: 3,
        restDisplacementThreshold: 0.1,
        restSpeedThreshold: 0.1,
      }).start();
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
        easing: Easing.ease
      }).start();
    }
  }, [isMenuVisible, isMenuOpen]);

  const toggleMenu = () => {
    if (isAnimating) return; // Prevent toggle during animation
    setIsAnimating(true);

    const willOpen = !isMenuOpen;
    const toValue = willOpen ? 0 : Dimensions.get('window').width;
    const duration = 300;

    if (willOpen) {
      // 메뉴 열기: 애니메이션은 useEffect에서 담당
      setIsMenuOpen(true);
      setIsMenuVisible(true);
      setIsAnimating(false);
      return;
    }

    // 메뉴 닫기 애니메이션
    Animated.parallel([
      Animated.spring(slideAnim, {
        toValue,
        useNativeDriver: true,
        damping: 22,
        mass: 0.8,
        stiffness: 150,
        velocity: -1,
        restDisplacementThreshold: 0.1,
        restSpeedThreshold: 0.1,
      }),
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration,
        useNativeDriver: true,
        easing: Easing.ease
      }),
    ]).start(({ finished }) => {
      setIsAnimating(false);
      setIsMenuOpen(false);
      setIsMenuVisible(false);
    });
  };

  const closeMenu = () => {
  if (isMenuOpen) toggleMenu();
};

const handleLogout = async () => {
  try {
    // 1️⃣ 햄버거 즉시 복구
    slideAnim.setValue(Dimensions.get('window').width);
    fadeAnim.setValue(0);

    setIsMenuOpen(false);
    setIsMenuVisible(false);

    // 2️⃣ 토큰 삭제
    await AsyncStorage.multiRemove(["accessToken", "refreshToken"]);

    // 3️⃣ 로그인 상태 변경
    setUser(null);

  } catch (error) {
    console.error('Logout error:', error);
    Alert.alert('Error', 'An error occurred during logout');
  }
};


  const getEnroll = async () => {
    try {
      if (!isLoggedIn) {
        return;
      }

      const response = await authFetch(`/enrolls`, {
        method: 'GET',
        headers: {
          "Content-Type": "application/json",
        },
      });

      if (response.ok) {
        const data = await response.json();
        setEnrollInfo(data);
      } else {
        throw new Error('Failed to fetch reservation data');
      }
    } catch (error) {
      console.error('Error during reservation fetch:', error);
    }
  };    

  const getPt = async () => {
    try {
      if (!isLoggedIn) {
        return;
      }

      const date = new Date();
      const year = date.getFullYear();
      const month = date.getMonth() + 1;

      const response = await authFetch(`/reservations?year=${year}&month=${month}`, {
        method: 'GET',
        headers: {
          "Content-Type": "application/json",
        },
      });

      if (response.ok) {
        const data = await response.json();
        setReservationTotal(data.total);
      } else {
        throw new Error('Failed to fetch reservation data');
      }
    } catch (error) {
      console.error('Error during reservation fetch:', error);
    }
  };  


  const getEntrance = async () => {
    try {
      if (!isLoggedIn) {
        return;
      }

      const date = new Date();
      const year = date.getFullYear();
      const month = date.getMonth() + 1;

      console.log(month);

      const response = await authFetch(`/entrances?year=${year}&month=${month}`, {
        method: 'GET',
        headers: {
          "Content-Type": "application/json",
        },
      });

      if (response.ok) {
        const data = await response.json();
        setAttendanceTotal(data.total);
      } else {
        throw new Error('Failed to fetch entrance data');
      }
    } catch (error) {
      console.error('Error during entrance fetch:', error);
    }
  };

  
const loginCheck = async () => {
  const token = await AsyncStorage.getItem("accessToken");

  if (!token) {
    return;
  }

  try {
    const userData = await fetchUser();
    setUser(userData);
  } catch (e) {
    console.log("토큰 파싱 실패", e);
    setUser(null);
  }
};


return (
  <SafeAreaProvider>
        <MessageProvider>
          <NoticeProvider>
          <StatusBar barStyle="dark-content" />

          <NavigationContainer
            ref={(container) => {
              navigation.current = container;
            }}
          >
            <Stack.Navigator
              screenOptions={{
                headerStyle: {
                  backgroundColor: '#333',
                },
                headerTintColor: '#fff',
                headerTitleStyle: {
                  fontWeight: 'bold',
                },
              }}
            >

              {/* =====================================================
                  로그인 사용자
                  ===================================================== */}
              {appMode === 'authenticated' && (
                <>
                  <Stack.Screen
                    name="Home"
                    options={{
                      headerTitle: '',
                      headerLeft: () => (
                        <Image
                          source={require('./assets/logo.png')}
                          style={styles.logo}
                          resizeMode="contain"
                        />
                      ),
                      headerRight: () => (
                        <TouchableOpacity
                          onPress={() => toggleMenu()}
                          style={styles.menuButton}
                          activeOpacity={0.7}
                        >
                          <Animated.View
                            style={[
                              styles.hamburgerLine,
                              {
                                transform: [
                                  {
                                    rotate: slideAnim.interpolate({
                                      inputRange: [
                                        0,
                                        Dimensions.get('window').width,
                                      ],
                                      outputRange: ['45deg', '0deg'],
                                    }),
                                  },
                                ],
                              },
                            ]}
                          />

                          <Animated.View
                            style={[
                              styles.hamburgerLine,
                              {
                                opacity: slideAnim.interpolate({
                                  inputRange: [
                                    0,
                                    Dimensions.get('window').width / 2,
                                    Dimensions.get('window').width,
                                  ],
                                  outputRange: [0, 0.5, 1],
                                }),
                              },
                            ]}
                          />

                          <Animated.View
                            style={[
                              styles.hamburgerLine,
                              {
                                transform: [
                                  {
                                    rotate: slideAnim.interpolate({
                                      inputRange: [
                                        0,
                                        Dimensions.get('window').width,
                                      ],
                                      outputRange: ['-45deg', '0deg'],
                                    }),
                                  },
                                ],
                              },
                            ]}
                          />
                        </TouchableOpacity>
                      ),
                    }}
                  >
                    {(props) => (
<HomeScreen
  {...props}
  attendanceTotal={attendanceTotal}
  reservationTotal={reservationTotal}
  enrollInfo={enrollInfo}
  isMenuOpen={isMenuOpen}
  toggleMenu={toggleMenu}
/>
                    )}
                  </Stack.Screen>

                  <Stack.Screen
                    name="Trainer"
                    component={TrainerScreen}
                    options={{ title: t('menu.trainer') }}
                  />

                  <Stack.Screen
                    name="TrainerDetail"
                    component={TrainerDetailScreen}
                    options={{ title: t('menu.trainer') }}
                  />

                  <Stack.Screen
                    name="Attendance"
                    component={AttendanceScreen}
                    options={{ title: t('menu.attendance') }}
                  />

                  <Stack.Screen
                    name="Pt"
                    component={PtScreen}
                    options={{ title: t('menu.pt') }}
                  />

                  <Stack.Screen
                    name="UserWeight"
                    component={UserWeightScreen}
                    options={{ title: t('menu.user_weight') }}
                  />

                  <Stack.Screen
                    name="UserWeightForm"
                    component={UserWeightFormScreen}
                    options={{ title: t('menu.user_weight') }}
                  />

                  <Stack.Screen
                    name="UserHeightForm"
                    component={UserHeightFormScreen}
                    options={{ title: t('menu.user_height') }}
                  />

                  <Stack.Screen
                    name="Counsel"
                    component={CounselScreen}
                    options={{ title: t('menu.counsel') }}
                  />

                  <Stack.Screen
                    name="CounselForm"
                    component={CounselFormScreen}
                    options={{ title: t('menu.counsel') }}
                  />

                  <Stack.Screen
                    name="CounselDetail"
                    component={CounselDetailScreen}
                    options={{ title: t('menu.counsel') }}
                  />

                  <Stack.Screen
                    name="Stop"
                    component={StopScreen}
                    options={{ title: t('menu.stop') }}
                  />

                  <Stack.Screen
                    name="StopForm"
                    component={StopFormScreen}
                    options={{ title: t('stop.form') }}
                  />

                  <Stack.Screen
                    name="StopDetail"
                    component={StopDetailScreen}
                    options={{ title: t('menu.stop') }}
                  />
                  
                  <Stack.Screen
                    name="NoticeDetail"
                    component={NoticeDetailScreen}
                    options={{ title: t('menu.notice') }}
                  />

                  <Stack.Screen
                    name="MessageDetail"
                    component={MessageDetailScreen}
                    options={{ title: t('menu.message') }}
                  />

                  <Stack.Screen
                    name="User"
                    component={UserScreen}
                    options={{ title: t('menu.user') }}
                  />

                  <Stack.Screen
                    name="BarcodeScreen"
                    component={BarcodeScreen}
                    options={{ title: t('tabMenu.barcode') }}
                  />

                  <Stack.Screen
                    name="QRScreen"
                    component={QRScreen}
                    options={{ title: t('tabMenu.qrcode') }}
                  />
                  
<Stack.Screen
  name="Profile"
  component={ProfileScreen}
  options={{ headerShown: false }}
/>

<Stack.Screen
  name="Exercise"
  component={ExerciseScreen}
  options={{ title: t('menu.exercise') }}
/>
                </>
              )}


              {/* =====================================================
                  비회원 사용자
                  Profile 작성 완료 → Home
                  ===================================================== */}
              {appMode === 'guest' && (
                <>
                  <Stack.Screen
                    name="Home"
                    options={{
                      headerTitle: '',
                      headerLeft: () => (
                        <Image
                          source={require('./assets/logo.png')}
                          style={styles.logo}
                          resizeMode="contain"
                        />
                      ),
                      headerRight: () => (
                        <TouchableOpacity
                          onPress={() => toggleMenu()}
                          style={styles.menuButton}
                          activeOpacity={0.7}
                        >
                          <Animated.View
                            style={[
                              styles.hamburgerLine,
                              {
                                transform: [
                                  {
                                    rotate: slideAnim.interpolate({
                                      inputRange: [
                                        0,
                                        Dimensions.get('window').width,
                                      ],
                                      outputRange: ['45deg', '0deg'],
                                    }),
                                  },
                                ],
                              },
                            ]}
                          />

                          <Animated.View
                            style={[
                              styles.hamburgerLine,
                              {
                                opacity: slideAnim.interpolate({
                                  inputRange: [
                                    0,
                                    Dimensions.get('window').width / 2,
                                    Dimensions.get('window').width,
                                  ],
                                  outputRange: [0, 0.5, 1],
                                }),
                              },
                            ]}
                          />


                          <Animated.View
                            style={[
                              styles.hamburgerLine,
                              {
                                transform: [
                                  {
                                    rotate: slideAnim.interpolate({
                                      inputRange: [
                                        0,
                                        Dimensions.get('window').width,
                                      ],
                                      outputRange: ['-45deg', '0deg'],
                                    }),
                                  },
                                ],
                              },
                            ]}
                          />
                        </TouchableOpacity>
                      ),
                    }}
                  >
                    {(props) => (
<HomeScreen
  {...props}
  attendanceTotal={attendanceTotal}
  reservationTotal={reservationTotal}
  enrollInfo={enrollInfo}
  isMenuOpen={isMenuOpen}
  toggleMenu={toggleMenu}
/>
                    )}
                  </Stack.Screen>

                  <Stack.Screen
                    name="Trainer"
                    component={TrainerScreen}
                    options={{ title: t('menu.trainer') }}
                  />

                  <Stack.Screen
                    name="TrainerDetail"
                    component={TrainerDetailScreen}
                    options={{ title: t('menu.trainer') }}
                  />

                  <Stack.Screen
                    name="Attendance"
                    component={AttendanceScreen}
                    options={{ title: t('menu.attendance') }}
                  />

                  <Stack.Screen
                    name="Pt"
                    component={PtScreen}
                    options={{ title: t('menu.pt') }}
                  />

                  <Stack.Screen
                    name="UserWeight"
                    component={UserWeightScreen}
                    options={{ title: t('menu.user_weight') }}
                  />

                  <Stack.Screen
                    name="UserWeightForm"
                    component={UserWeightFormScreen}
                    options={{ title: t('menu.user_weight') }}
                  />

                  <Stack.Screen
                    name="UserHeightForm"
                    component={UserHeightFormScreen}
                    options={{ title: t('menu.user_height') }}
                  />

                  <Stack.Screen
                    name="Counsel"
                    component={CounselScreen}
                    options={{ title: t('menu.counsel') }}
                  />

                  <Stack.Screen
                    name="CounselForm"
                    component={CounselFormScreen}
                    options={{ title: t('menu.counsel') }}
                  />

                  <Stack.Screen
                    name="CounselDetail"
                    component={CounselDetailScreen}
                    options={{ title: t('menu.counsel') }}
                  />

                  <Stack.Screen
                    name="Stop"
                    component={StopScreen}
                    options={{ title: t('menu.stop') }}
                  />

                  <Stack.Screen
                    name="StopForm"
                    component={StopFormScreen}
                    options={{ title: t('stop.form') }}
                  />

                  <Stack.Screen
                    name="StopDetail"
                    component={StopDetailScreen}
                    options={{ title: t('menu.stop') }}
                  />

                  <Stack.Screen
                    name="NoticeDetail"
                    component={NoticeDetailScreen}
                    options={{ title: t('menu.notice') }}
                  />

                  <Stack.Screen
                    name="MessageDetail"
                    component={MessageDetailScreen}
                    options={{ title: t('menu.message') }}
                  />

                  <Stack.Screen
                    name="User"
                    component={UserScreen}
                    options={{ title: t('menu.user') }}
                  />

                  <Stack.Screen
                    name="BarcodeScreen"
                    component={BarcodeScreen}
                    options={{ title: t('tabMenu.barcode') }}
                  />
                  
                  <Stack.Screen
                    name="QRScreen"
                    component={QRScreen}
                    options={{ title: t('tabMenu.qrcode') }}
                  />

                  <Stack.Screen
                    name="Exercise"
                    component={ExerciseScreen}
                     options={{ title: t('menu.exercise') }}
                  />
                </>
              )}


              {/* =====================================================
                  비회원 Profile 작성
                  ===================================================== */}
              {appMode === 'profile' && (
<Stack.Screen
  name="Profile"
  component={ProfileScreen}
  options={{ headerShown: false }}
/>
              )}


              {/* =====================================================
                  로그인 화면
                  ===================================================== */}
              {appMode === 'login' && (
                <Stack.Screen
                  name="Login"
                  options={{
                    headerShown: false,
                  }}
                >
                  {(props) => (
                      <LoginScreen />
                  )}
                </Stack.Screen>
              )}

            </Stack.Navigator>


            {/* =====================================================
                Overlay + Side Menu
                ===================================================== */}
            {isMenuVisible && (
              <View style={StyleSheet.absoluteFill}>

                <TouchableWithoutFeedback onPress={closeMenu}>
                  <Animated.View
                    style={[
                      StyleSheet.absoluteFill,
                      {
                        backgroundColor: 'rgba(0, 0, 0, 0.5)',
                        opacity: fadeAnim,
                      },
                    ]}
                  />
                </TouchableWithoutFeedback>

                <Animated.View
                  style={[
                    styles.slideMenu,
                    {
                      transform: [
                        {
                          translateX: slideAnim,
                        },
                      ],
                    },
                  ]}
                >
                  <View style={styles.menuContent}>

                    <Text style={styles.menuTitle}>
                      메뉴
                    </Text>

                    <View style={styles.sideMenuItems}>

                      <TouchableOpacity
                        style={styles.sideMenuItem}
                        onPress={() => {
                          closeMenu();
                          navigation.current.navigate('Trainer');
                        }}
                      >
                        <Text style={styles.sideMenuItemText}>
                          {t('menu.trainer')}
                        </Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={styles.sideMenuItem}
                        onPress={() => {
                          closeMenu();
                          navigation.current.navigate('Exercise');
                        }}
                      >
                        <Text style={styles.sideMenuItemText}>
                          {t('menu.exercise')}
                        </Text>
                      </TouchableOpacity>



                      <TouchableOpacity
                        style={styles.sideMenuItem}
                        onPress={() => {
                          closeMenu();

                          navigation.current.navigate('Home', {
                            targetTab: 'first',
                          });
                        }}
                      >
                        <Text style={styles.sideMenuItemText}>
                          {t('menu.message')}
                        </Text>
                      </TouchableOpacity>
                      


                      {/* 로그인 / 로그아웃 */}
                      {isLoggedIn ? (
                        <TouchableOpacity
                          style={[
                            styles.sideMenuItem,
                            styles.logoutItem,
                          ]}
                          onPress={handleLogout}
                        >
                          <View style={styles.logoutContent}>

                            <Icon
                              name="sign-out-alt"
                              type="font-awesome-5"
                              color="#fff"
                              size={16}
                              style={styles.logoutIcon}
                            />

                            <Text style={styles.logoutText}>
                              {t('common.logout')}
                            </Text>

                          </View>
                        </TouchableOpacity>
                      ) : (
                        <TouchableOpacity
                          style={[
                            styles.sideMenuItem,
                            styles.logoutItem,
                          ]}
                          onPress={() => {
                            closeMenu();
                            setUser(null);
                            setUseGuest(false);
                            setHasCompletedStart(false);
                          }}
                        >
                          <View style={styles.logoutContent}>

                            <Icon
                              name="sign-out-alt"
                              type="font-awesome-5"
                              color="#fff"
                              size={16}
                              style={styles.logInIcon}
                            />

                            <Text style={styles.logoutText}>
                              {t('menu.login')}
                            </Text>

                          </View>
                        </TouchableOpacity>
                      )}

                    </View>
                  </View>
                </Animated.View>

              </View>
            )}

          </NavigationContainer>
          </NoticeProvider>
        </MessageProvider>
        </SafeAreaProvider>
);
};

const styles = StyleSheet.create({

  header: {
    backgroundColor: '#333',
    paddingVertical: 15,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 15,
  },
  headerTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  logo: {
    height: 28,
    width: 230,
    marginLeft: 15,
  },
  menuButton: {
    padding: 15,
    marginRight: 5,
  },
  hamburgerLine: {
    width: 25,
    height: 3,
    backgroundColor: '#fff',
    marginVertical: 3,
    borderRadius: 1,
  },
  slideMenu: {
    position: 'absolute',
    top: 0,
    right: 0,
    width: '70%',
    height: '100%',
    backgroundColor: '#808080',
    zIndex: 2,
  },
  menuContent: {
    padding: 20,
  },
  navButton: {
    backgroundColor: '#333',
    padding: 15,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  navButtonText: {
    color: '#000',
    fontSize: 16,
    fontWeight: 'bold',
    textAlign: 'center'
  },
  subMenuHeader: {
    height: 60,
    backgroundColor: '#333',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 15,
  },
  sideMenuItems: {
    marginTop: 20,
  },
  sideMenuItem: {
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#444',
  },
  sideMenuItemText: {
    color: '#fff',
    fontSize: 16,
  },
  logoutItem: {
    marginTop: 20,
    backgroundColor: '#ccc',
    borderRadius: 5,
    flexDirection: 'row',
    alignItems: 'center',
  },
  logoutContent: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoutIcon: {
    marginRight: 8,
  },
  logoutText: {
    color: '#fff',
    fontSize: 16,
    textAlign: 'center',
  },
startLoading: {
  flex: 1,
  justifyContent: 'center',
  alignItems: 'center',
},  
});

export default App;
import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  ScrollView,
  Dimensions,
  Alert,
  Platform,
  PermissionsAndroid,
  AppState
} from 'react-native';
import {Trans, useTranslation} from 'react-i18next';
import { TabView, SceneMap, TabBar } from 'react-native-tab-view';
import DeviceBrightness from '@adrianso/react-native-device-brightness';
import { useUser } from './src/contexts/UserContext';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Lightbox from 'react-native-lightbox-v2';
import MessageScreen from './MessageScreen';
import NoticeScreen from './NoticeScreen';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { uploadProfileImageFlow } from './src/utils/profileImageUploader';
import { authFetch } from './src/utils/api';
import i18n from './i18n/i18n';
import { useMessageContext } from "./src/contexts/MessageContext";
import Barcode from '@kichiyaki/react-native-barcode-generator';
import QRCode from 'react-native-qrcode-svg';
import { captureRef } from 'react-native-view-shot';
import { CameraRoll } from '@react-native-camera-roll/camera-roll';
import {
  BannerAd,
  BannerAdSize,
} from 'react-native-google-mobile-ads';
import {
  Gesture,
  GestureDetector,
} from 'react-native-gesture-handler';
import AppText from './src/components/appText';
import { ADMOB_BANNER_ID, USE_QRCODE } from './Config';

const HomeScreen = ({navigation, route, isMenuOpen,  toggleMenu, attendanceTotal, reservationTotal, enrollInfo}) => {
    const { t } = useTranslation();
    const [index, setIndex] = useState(1);



    const [brightness, setBrightness] = useState();
    const windowWidth = Dimensions.get('window').width;
    const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const originalBrightnessRef = useRef(null);    
    const [branch, setBranch] = useState();
    const { user, appMode } = useUser();

const [routes] = useState([
  { key: 'first', title: t('tabMenu.message') },
  { key: 'second', title: t('tabMenu.menu') },
  {
    key: 'third',
    title: USE_QRCODE.includes(Number(user?.branch_id))
      ? t('tabMenu.qrcode')
      : t('tabMenu.barcode'),
  },
]);

    const LAST_TAB_KEY = 'lastTab';
    
    useEffect(() => {
      if (route.params?.targetTab === 'first') {
        setIndex(0);
      }
    }, [route.params]);

useEffect(() => {
  const fetchBranch = async () => {

    if (appMode === 'guest') {
      setBranch({ id: 1 });
      return;
    }

    try {
      const response = await authFetch(`/branches/me`, {
        headers: {
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        throw new Error('Failed to fetch branch data');
      }

      const data = await response.json();

      setBranch(data);

    } catch (error) {
      console.error('Error fetching branch:', error);
    }
  };

  fetchBranch();
}, [appMode]);

    
      // 앱 시작 시 저장된 탭 인덱스 로딩
  useEffect(() => {
    const loadLastTab = async () => {
      const saved = await AsyncStorage.getItem(LAST_TAB_KEY);
      if (saved !== null) setIndex(Number(saved));
    };
    loadLastTab();
  }, []);

  // 탭 변경 시 저장
  const handleIndexChange = async (newIndex: number) => {
    setIndex(newIndex);
    await AsyncStorage.setItem(LAST_TAB_KEY, newIndex.toString());
  };
    

useEffect(() => {
  const setupBrightness = async () => {
    if (index === 2) {
      // 원래 밝기 저장 (한 번만)
      if (originalBrightnessRef.current === null) {
        originalBrightnessRef.current =
          await DeviceBrightness.getBrightnessLevel();
      }

      await DeviceBrightness.setBrightnessLevel(1);

      timeoutRef.current = setTimeout(() => {
        if (originalBrightnessRef.current !== null) {
          DeviceBrightness.setBrightnessLevel(
            originalBrightnessRef.current
          );
        }
      }, 17200);
    } else {
      restoreBrightness();
    }
  };

  const restoreBrightness = () => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }

    if (originalBrightnessRef.current !== null) {
      DeviceBrightness.setBrightnessLevel(
        originalBrightnessRef.current
      );
      originalBrightnessRef.current = null;
    }
  };

  setupBrightness();

  // 화면 사라질 때
  return () => {
    restoreBrightness();
  };
}, [index]);

// 앱 백그라운드 감지
useEffect(() => {
  const subscription = AppState.addEventListener('change', state => {
    if (state !== 'active') {
      if (originalBrightnessRef.current !== null) {
        DeviceBrightness.setBrightnessLevel(
          originalBrightnessRef.current
        );
      }
    }
  });

  return () => subscription.remove();
}, []);

    const renderScene = SceneMap({
      first: () => <FirstRoute navigation={navigation} t={t} user={user} />,
      second: () => <SecondRoute navigation={navigation} t={t} user={user} attendanceTotal={attendanceTotal} reservationTotal={reservationTotal} enrollInfo={enrollInfo} />,
      third: () => <ThirdRoute navigation={navigation} t={t} user={user} />
      });

      useEffect(() => {
        if(Platform.OS == 'ios') {
          DeviceBrightness.getBrightnessLevel().then((luminous) =>  {
            setBrightness(luminous);
          });
        } else {
          DeviceBrightness.getSystemBrightnessLevel().then((luminous) =>  {
            setBrightness(luminous);
          });
        }
    }, []);



      // Dimensions를 state로 관리
  const [layout, setLayout] = useState({
    width: Dimensions.get('window').width,
    height: Dimensions.get('window').height
  });

  // 화면 크기 변경 감지
  useEffect(() => {
    const subscription = Dimensions.addEventListener('change', ({ window }) => {
      setLayout({ width: window.width, height: window.height });
    });

    return () => subscription?.remove();
  }, []);

  const getDrawerNavigation = () => {
  let current = navigation;

  while (current) {
    if (current.getState?.()?.type === 'drawer') {
      return current;
    }

    current = current.getParent?.();
  }

  return null;
};

const mainImageGesture = Gesture.Pan()
  .activeOffsetX(-30)
  .failOffsetY([-20, 20])
  .onEnd((event) => {
    if (event.translationX < -60 && !isMenuOpen) {
      toggleMenu();
    }
  })
  .runOnJS(true);
    
  // 나머지 코드는 기존과 동일
  return (
    <View style={styles.container}>
      <View style={styles.imageContainer}>
<GestureDetector gesture={mainImageGesture}>
            {branch?.picture?.picture_url ? (
              <Image
                source={{uri: `https://humake.blob.core.windows.net/humake/branch/${branch.id}/${branch.picture.picture_url}`}}
                style={styles.mainImage}
                resizeMode="cover"
              />
            ) : (
    <Image
      source={require('./assets/main.jpg')}
      style={[styles.mainImage, { width: windowWidth }]}
      resizeMode="cover"
    />
            )}

</GestureDetector>
  </View>
      {/* Tab View */}
      <View style={styles.tabContainer}>
      <TabView
          navigationState={{ index, routes }}
          renderScene={renderScene}
          onIndexChange={handleIndexChange}
          initialLayout={{ width: windowWidth }}
          style={styles.tabView}
          renderTabBar={props => (
            <TabBar
              {...props}
              indicatorStyle={styles.tabIndicator}
              style={styles.tabBar}
              tabStyle={styles.tab}
              labelStyle={styles.tabLabel}
              renderLabel={({ route, focused }) => (
                <AppText style={[styles.tabLabel, { opacity: focused ? 1 : 0.7 }]}>
                  {route.title}
                  </AppText>
              )}
            />
    )}
  />

  {/* AdMob Banner */}
      <View style={styles.adContainer}>
        <BannerAd
          unitId={ADMOB_BANNER_ID}
          size={BannerAdSize.BANNER}
        />
      </View>
</View>
</View>
  );
};


const FirstRoute = ({ navigation, t, user }) => {
const [selectedCategory, setSelectedCategory] = useState(1);
const { refreshMessages } = useMessageContext();


const prevCategoryRef = useRef(selectedCategory);


useEffect(() => {
const prev = prevCategoryRef.current;


if (prev !== 1 && selectedCategory === 1) {
refreshMessages(); // ✅ 진짜 원하는 타이밍
}


prevCategoryRef.current = selectedCategory;
}, [selectedCategory]);

  return (
    <View style={styles.tabContent}>
      <View style={styles.categoryContainer}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.categoryScroll}
        >
          <TouchableOpacity
            style={[
              styles.categoryButton,
              selectedCategory === 1 && styles.categoryButtonActive,
            ]}
            onPress={() => {
              setSelectedCategory(1)
            }}
          >
            <AppText
              style={[
                styles.categoryText,
                selectedCategory === 1 && styles.categoryTextActive,
              ]}
            >
            {t('menu.message')}
            </AppText>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[
              styles.categoryButton,
              selectedCategory === 2 && styles.categoryButtonActive,
            ]}
            onPress={() =>{
              setSelectedCategory(2)
            }}
          >
            <AppText
              style={[
                styles.categoryText,
                selectedCategory === 2 && styles.categoryTextActive,
              ]}
            >
            {t('menu.notice')}
            </AppText>
          </TouchableOpacity>
        </ScrollView>
      </View>
      
      <View style={styles.listContent}>
{ selectedCategory === 1 ? (
<MessageScreen navigation={navigation} ></MessageScreen>
) : (
<NoticeScreen navigation={navigation}></NoticeScreen>
)}
      </View>
    </View>
  );
};



// Tab screens
const SecondRoute = ({navigation, t, user, attendanceTotal, reservationTotal, enrollInfo}) => {
  const now = new Date();
  const monthStr = now.toLocaleString(i18n.language, { month: "long" });

const handleUploadProfileImage = async (image) => {
  // 여기서 서버 업로드
  const formData = new FormData();
  formData.append('picture', {
    uri: image.uri,
    name: image.name,
    type: image.type,
  });


  const res = await authFetch('/user_pictures', {
    method: 'POST',
    body: formData,
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });

  if (!res.ok) {
    throw new Error('upload failed');
  }
};

const formatDate = (dateStr, locale) =>
  new Date(dateStr).toLocaleDateString(locale, {
    year: "numeric",
    month: "long",
    day: "numeric"
  });

const diffDaysFromToday = (dateStr) => {
  const todayStr = new Date().toISOString().slice(0, 10);

  const toUtcDate = (d) => {
    const [y, m, day] = d.split('-').map(Number);
    return Date.UTC(y, m - 1, day);
  };

  return (toUtcDate(dateStr) - toUtcDate(todayStr)) / 86400000;
};  

const renderEnrollInfo = (enrollInfo) => {
  if (!enrollInfo || !enrollInfo.total) {
    return (
      <View style={styles.enrollInfoContainer}>
        <AppText style={styles.enrollInfoText}>{t('user.enroll_info_failed')}</AppText>
      </View>
    );
  }

  const endDateStr = enrollInfo.enroll_list[0].end_date;
  const formattedDate = formatDate(endDateStr, i18n.language);
  const diffDays = diffDaysFromToday(endDateStr);

  return (
    <View style={styles.enrollInfoContainer}>
      <AppText style={styles.enrollInfoText}>
        <Trans
          i18nKey="deadline.remaining"
          values={{ date: formattedDate, days: Math.max(0, diffDays) }}
          components={[
            <AppText key="date" />,
            <AppText key="days" style={styles.enrollInfoHighlight} />
          ]}
        />
      </AppText>
    </View>
  );
};
    

  return (
    <View style={styles.tabContent}>
      <ScrollView 
        contentContainerStyle={styles.menuScrollContainer}
        showsVerticalScrollIndicator={false}
      >
<View style={styles.memberCard}>
  <View style={{ flexDirection: 'row', alignItems: 'center', width: '100%'}}>
    <View style={styles.memberImageContainer}>
        {/* <TouchableOpacity
        onPress={() => uploadProfileImageFlow(handleUploadProfileImage, user.id)}
        activeOpacity={0.8}
      >
        {user?.picture?.picture_url ? (
          <Lightbox activeProps={{ style: styles.fullScreenImage }}>
            <Image
              source={{
                uri: `https://humake.blob.core.windows.net/humake/user/${user?.branch_id}/${user.picture.picture_url}`,
              }}
              style={styles.memberImage}
              resizeMode="cover"
            />
          </Lightbox>
        ) : (  */}
<TouchableOpacity activeOpacity={0.8}>
{user?.picture?.picture_url ? (
<Lightbox activeProps={{ style: styles.fullScreenImage }}>
<Image
source={{
uri: `https://humake.blob.core.windows.net/humake/user/${user?.branch_id}/${user.picture.picture_url}`,
}}
style={styles.memberImage}
resizeMode="cover"
/>
</Lightbox>
) : (
<Image
source={require('./assets/photo_none.gif')}
style={styles.memberImage}
resizeMode="cover"
/>
)}
</TouchableOpacity>
       {/*  )}  
      </TouchableOpacity>*/}
    </View>
    {/* userInfo와 enrollInfo를 세로로 묶어서 이미지 오른쪽에 배치 */}
    <View style={{ flexDirection: 'column', justifyContent: 'center', alignItems: 'flex-start', flex: 1, marginLeft: 20 }}>
      <TouchableOpacity onPress={() => navigation.navigate('User')}>
        <Text style={styles.memberText}>[{user?.name || ''}]{t('common.user_card')}</Text>

      {renderEnrollInfo(enrollInfo)}
            </TouchableOpacity>
    </View>
  </View>
</View>

        <View style={styles.menuContainer}>
          <TouchableOpacity
            style={styles.imageButton}
            onPress={() => navigation.navigate('Trainer')}>
          {user?.trainer?.picture?.picture_url ?  ( 
            <Image
            source={{uri: `https://humake.blob.core.windows.net/humake/employee/${user?.branch_id}/${user.trainer.picture.picture_url}`}}
            style={[styles.imageIcon, { borderRadius: 24 }]}
          />
          ) : (
            <Image
              source={require('./assets/photo_none.gif')}
              style={[styles.imageIcon, { borderRadius: 24 }]}
            />
          )}
{user?.trainer ? (
  <View style={styles.imageButtonTextWrapper}>
    <AppText style={styles.imageButtonText}>
      {t('menu.my_trainer')}
    </AppText>
    <AppText style={[styles.imageButtonText, styles.highlightText]}>
      {user.trainer.name}
    </AppText>
  </View>
) : (
  <View style={styles.imageButtonTextWrapper}>
    <AppText style={styles.imageButtonText}>
      {t('menu.my_trainer')}
    </AppText>
    <AppText style={[styles.imageButtonText, styles.highlightText]}>
      {t('common.none')}
    </AppText>
  </View>
)}
          </TouchableOpacity>
          
          <TouchableOpacity
            style={styles.imageButton}
            onPress={() => navigation.navigate('Attendance')}>
            <Image
              source={require('./assets/attendance.png')}
              style={styles.imageIcon}
            />
            <AppText style={styles.imageButtonText}>{t('menu.attendance')}({monthStr})</AppText>
            <AppText style={[styles.imageButtonText,{textAlign: 'center', color: '#ff8d1d'}]}>{attendanceTotal} {t('common.times')}</AppText>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={styles.imageButton}
            onPress={() => navigation.navigate('UserWeight')}>
            <Image
              source={require('./assets/user_weight.png')}
              style={styles.imageIcon}
            />
            <AppText style={styles.imageButtonText}>{t('menu.user_weight')}</AppText>
            {user?.user_weight ? (
            <AppText style={[styles.imageButtonText,{textAlign: 'center', color: '#ff8d1d'}]}>{user.user_weight?.weight}kg</AppText>            
            ) : (
            <AppText style={[styles.imageButtonText,{textAlign: 'center', color: '#ff8d1d'}]}>{t('common.none')}</AppText>            
            )}
          </TouchableOpacity>

  
          <TouchableOpacity
            style={styles.imageButton}
            onPress={() => navigation.navigate('Pt')}>
            <Image
              source={require('./assets/pt.png')}
              style={styles.imageIcon}
            />
            <AppText style={styles.imageButtonText}>{t('menu.pt')}({monthStr})</AppText>
            <AppText style={[styles.imageButtonText,{textAlign: 'center', color: '#ff8d1d'}]}>{reservationTotal} {t('common.times')}</AppText>
          </TouchableOpacity>
  
          <TouchableOpacity
            style={styles.imageButton}
            onPress={() => navigation.navigate('Stop')}>
            <Image
              source={require('./assets/stop.png')}
              style={styles.imageIcon}
            />
            <AppText style={styles.imageButtonText}>{t('menu.stop')}</AppText>
          </TouchableOpacity>
  
          <TouchableOpacity
            style={styles.imageButton}
            onPress={() => navigation.navigate('Counsel')}>
            <Image
              source={require('./assets/counsel.png')}
              style={styles.imageIcon}
            />
            <AppText style={styles.imageButtonText}>{t('menu.counsel')}</AppText>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
};
  
  // SecondRoute.tsx
  const ThirdRoute = ({navigation, t, user}) => {
    const viewShotRef = useRef();

    const {
      setUser,
      useGuest,
      setUseGuest,
      hasCompletedStart,
      setHasCompletedStart,
      isLoggedIn,
      appMode,
      isLoading,
    } = useUser();

const requestPermission = async () => {
  if (Platform.OS === 'android') {
    if (Platform.Version >= 33) {
      const granted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.READ_MEDIA_IMAGES,
      );
      return granted === PermissionsAndroid.RESULTS.GRANTED;
    } else {
      const granted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE,
      );
      return granted === PermissionsAndroid.RESULTS.GRANTED;
    }
  }
  return true;
};

const downloadBarcode = async () => {
  const hasPermission = await requestPermission();
  if (!hasPermission) return;

  try {
    const uri = await captureRef(viewShotRef, {
      format: 'png',
      quality: 1,
    });

    try {
      await CameraRoll.save(uri, { type: 'photo' });
      Alert.alert(t('common.barcode_saved'));
    } catch (saveError) {
      console.log('Save error:', saveError);
      Alert.alert(t('common.barcode_saved'));
    }

  } catch (captureError) {
    console.log('Capture error:', captureError);
    Alert.alert(t('common.error_barcode_saved'));
  }
};



return (
  <View style={styles.tabContent}>
    {user &&  (
  <TouchableOpacity
    style={styles.fullScreenButton}
    onPress={() =>
      navigation.navigate(
        USE_QRCODE.includes(Number(user?.branch_id)) ? 'QRScreen' : 'BarcodeScreen'
      )
    }
  >
    <Ionicons name="expand" size={24} color="#fff" />
  </TouchableOpacity>
    )}

    <View
      style={{
        alignItems: 'center',
        marginTop: 30,
        flex: 1,
        justifyContent: 'flex-start',
      }}
    >
      {user ? (
        USE_QRCODE.includes(Number(user?.branch_id)) ? (
          <QRCode
            value={String(user.access_card.card_no)}
            size={200}
            color="#000000"
            backgroundColor="#FFFFFF"
          />
        ) : (
          <View
            style={{
              alignItems: 'center',
              padding: 30,
              backgroundColor: '#fff',
              borderRadius: 10,
              elevation: 5,
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 2 },
              shadowOpacity: 0.25,
              shadowRadius: 3.84,
              width: '90%',
              maxWidth: 400,
            }}
          >
            <View
              ref={viewShotRef}
              collapsable={false}
              style={{
                backgroundColor: '#fff',
                padding: 20,
                alignItems: 'center',
              }}
            >
              <Barcode
                value={user.access_card.card_no}
                format="CODE128"
                options={{
                  width: 3,
                  height: 150,
                  margin: 20,
                  displayValue: true,
                  fontSize: 24,
                  fontOptions: 'bold',
                  font: 'Arial',
                  textMargin: 10,
                  textColor: '#000',
                }}
              />
            </View>

            <TouchableOpacity
              style={{
                marginTop: 20,
                padding: 10,
                backgroundColor: '#007AFF',
                borderRadius: 5,
                paddingHorizontal: 20,
              }}
              onPress={downloadBarcode}
            >
              <Text
                style={{
                  color: '#fff',
                  fontSize: 16,
                  fontWeight: 'bold',
                }}
              >
                {t('common.download_barcode')}
              </Text>
            </TouchableOpacity>
          </View>
        )
      ) : (
        <TouchableOpacity
          style={{
            marginTop: 20,
            padding: 10,
            backgroundColor: '#007AFF',
            borderRadius: 5,
            paddingHorizontal: 20,
          }}
          onPress={() => {
            setUser(null);
            setUseGuest(false);
            setHasCompletedStart(false);
          }}
        >
          <AppText
            style={{
              color: '#fff',
              fontSize: 16,
              fontWeight: 'bold',
            }}
          >
            {t('menu.login')}
          </AppText>
        </TouchableOpacity>
      )}
    </View>
  </View>
);

  }

  const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#fff',
      },

    
menuContainer: {
  flex: 1,
  paddingTop: 10,
  paddingHorizontal: 20,

  flexDirection: 'row',
  flexWrap: 'wrap',

  justifyContent: 'center', // ⬅️ 가로 중앙
  alignItems: 'center',     // ⬅️ 세로 중앙

  gap: 12,
},
    
      menuTitle: {
        color: '#fff',
        fontSize: 24,
        fontWeight: 'bold',
        marginBottom: 20,
        justifyContent: 'center',
        textAlign: 'center'
      },
      screenContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 0,
      },
      screenTitle: {
        fontSize: 24,
        fontWeight: 'bold',
        marginBottom: 20,
      },
      imageContainer: {
        width: '100%',
        height: 200,
        backgroundColor: '#f0f0f0',
        overflow: 'hidden',
      },
      mainImage: {
        height: 200,
      },
    
      placeholderImage: {
        width: '100%',
        height: '100%',
        backgroundColor: '#ccc',
        borderRadius: 30,
        justifyContent: 'center',
        alignItems: 'center',
      },
      placeholderText: {
        fontSize: 24,
        fontWeight: 'bold',
      },
imageButton: {
  width: '30%',
  alignItems: 'center',      // ⬅️ 아이콘 & 텍스트 중앙
  justifyContent: 'center',
  textAlign: 'center',

  marginBottom: 16,
  paddingVertical: 12,

  backgroundColor: 'transparent',
},
imageButtonTextWrapper: {
  width: '100%',        // ⬅️ 핵심
  alignItems: 'center', // ⬅️ 핵심
},

highlightText: {
  color: '#ff8d1d',
},
imageIcon: {
  width: 48,
  height: 48,
  marginBottom: 8,
  resizeMode: 'contain',
  alignSelf: 'center', // ⬅️ 안전핀
},
imageButtonText: {
  color: '#000',
  fontSize: 16,
  fontWeight: 'bold',
  backgroundColor: 'transparent',
  textAlign: 'center',   // ⬅️ 텍스트 중앙
  width: '100%',         // ⬅️ 기준 폭 고정
},
      tabContainer: {
        flex: 1,
        height: '100%',
        backgroundColor: '#fff',
      },
      tabView: {
        flex: 1,
        height: '100%',
      },
      tabBar: {
        backgroundColor: '#333',
        elevation: 0,
        shadowOpacity: 0,
        borderBottomWidth: 0,
        height: 50,
        width: '100%',
      },
      tabIndicator: {
        backgroundColor: '#007AFF',
        height: 3,
      },
      tab: {
        flex: 1,
        minWidth: 0,
        paddingHorizontal: 16,
      },
      tabLabel: {
        fontSize: 16,
        fontWeight: 'bold',
        textAlign: 'center',
        color: '#000'
      },
      tabContent: {
        flex: 1,
        padding: 16,
        backgroundColor: '#f3f3f3',
      },
      menuScrollContainer: {
        flexGrow: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 16,
      },
      tabText: {
        fontSize: 24,
        fontWeight: 'bold',
        marginBottom: 20,
      },
      memberImageContainer: {
        width: 60,
        height: 60,
        borderRadius: 30,
        marginRight: 12,
        overflow: 'hidden',
      },
      memberImage: {
        width: '100%',
        height: '100%',
      },
      fullScreenImage: {
        width: Dimensions.get('window').width,
        height: Dimensions.get('window').height,
        resizeMode: 'contain',
      },
      categoryContainer: { 
        paddingHorizontal: 0,
         marginBottom: 15 
      },
      categoryScroll: { paddingVertical: 0 },
      categoryButton: {
        paddingVertical: 8,
        paddingHorizontal: 12,
        backgroundColor: '#eee',
        borderRadius: 16,
        marginRight: 8,
        minWidth: 70,
        maxWidth: 100,
        height: 36,
        justifyContent: 'flex-start',
        alignItems: 'center',
      },
      categoryButtonActive: {
        backgroundColor: '#007AFF',
      },
      categoryText: {
        color: '#333',
        textAlign: 'center',
        fontSize: 14,
        lineHeight: 18,
      },
      categoryTextActive: {
        color: '#fff',
        textAlign: 'center',
        fontSize: 14,
        lineHeight: 18,
      },
      listContent: {
        flex: 1,
        padding: 0,
        marginTop: 0,
      },
      itemBox: {
        padding: 2,
        borderBottomWidth: 1,
        borderColor: '#ddd',
        alignItems: 'flex-start',
        justifyContent: 'flex-start',
      },
      scene: {
        flex: 1,
      },
      fullScreenButton: {
        position: 'absolute',
        right: 16,
        top: 16,
        padding: 8,
        borderRadius: 8,
        backgroundColor: '#333',
        zIndex: 100,
      },
memberCard: {
  flexDirection: 'column', // ← column으로 변경
  backgroundColor: '#fff',
  borderRadius: 10,
  elevation: 2,
  shadowColor: '#000',
  shadowOffset: { width: 0, height: 2 },
  shadowOpacity: 0.25,
  shadowRadius: 3.84,
  width: '90%',
  padding: 15,
  alignItems: 'flex-start',
  justifyContent: 'flex-start',
},
memberInfoContainer: {
  justifyContent: 'center',
  alignItems: 'flex-start',
},
memberText: {
  fontSize: 18,
  fontWeight: 'bold',
  color: '#333',
},
enrollInfoContainer: {
  alignSelf: 'flex-start',
  marginTop: 2,
  marginLeft: 0,
},
enrollInfoText: {
  fontSize: 16,
  color: '#333',
  textAlign: 'left',
  fontWeight: '400',
},
enrollInfoHighlight: {
  fontSize: 20,
  fontWeight: '700',
  color: '#ff8d1d',
},
adContainer: {
  alignItems: 'center',
  justifyContent: 'center',
  paddingVertical: 5,
  backgroundColor: '#fff',
},
});


  export default HomeScreen;
import React from 'react';
import {
  Alert,  
  View,
  Text,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { useRoute, useNavigation } from '@react-navigation/native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useStops } from './src/query/resources';
import { useApiQuery, useOfflineNoData } from './src/query/hooks';
import { hideApiItem } from './src/query/queryClient';
import { ensureOnline } from './src/utils/offline';
import { formatDateRange } from './src/utils/helper';

const StopDetailScreen = ({ navigation }) => {
  const { t } = useTranslation();
  const route = useRoute();
  const stopId = route.params?.id;
  const { stops } = useStops();

  // 목록에 있는 기본 정보 (상세 응답 전/오프라인일 때 표시)
  const listItem = stops.find((item: any) => String(item.id) === String(stopId));

  const stopQuery = useApiQuery(stopId ? `/stops/${stopId}` : null);
  const stop = stopQuery.data
    ? { ...listItem, ...stopQuery.data }
    : listItem ?? null;
  const loading = !stop && stopQuery.isLoading;
  const offlineNoData = useOfflineNoData(stopQuery);

    // 상담 ID가 없을 때
    if (!route.params?.id) {
      return (
        <View style={styles.errorContainer}>
          <Text style={styles.errorTitle}>{t('common.error')}</Text>
          <Text style={styles.errorMessage}>{t('counsel.noConsultation')}</Text>
          <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
            <Text style={styles.buttonText}>{t('common.backToList')}</Text>
          </TouchableOpacity>
        </View>
      );
    }


const showConfirm = () => {
    if (!ensureOnline()) return;

  Alert.alert(
    t('common.deleteConfirmTitle'),
    t('common.deleteConfirmMessage'),
    [
      {
        text: t('common.cancel'),
        onPress: () => console.log('Cancel'),
        style: 'cancel',
      },
      {
        text: t('common.confirm'),
        onPress: () => hideStop(),
      },
    ],
    { cancelable: true }
  );
};

  const hideStop = async () => {
    try {
      await hideApiItem({
        listUrl: '/stops',
        listKey: 'stop_list',
        id: stopId,
        hideUrl: `/stops/hide/${stopId}`,
      });
      navigation.goBack();
    } catch (error) {
      console.error('Error hiding stop:', error);
    }
  };

  const goBackToList = () => {
    navigation.setParams({ refresh: true });
  };


  if (loading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#000" />
      </View>
    );
  }

  if (!stop) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorTitle}>{t('common.error')}</Text>
        <Text style={styles.errorMessage}>{t(offlineNoData ? 'common.offline_no_data' : 'stop.noData')}</Text>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Text style={styles.buttonText}>{t('common.backToList')}</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
    {!stop.complete && (     
            <View style={styles.header}>
              <Ionicons 
                name="close-circle" 
                size={24} 
                color="#666"
                style={styles.closeButton}
                onPress={showConfirm}
              />
            </View>
      )}
      <ScrollView style={styles.scrollView}>
        <View style={styles.content}>
          <View style={styles.contentContainer}>
            <Text>{t('stop.stopPeriod')}</Text>
            <Text style={styles.title}>{formatDateRange(stop.stop_start_date, stop.stop_end_date)}</Text>
            <Text>{t('stop.content')}</Text>
            <Text style={styles.contentText}>{stop.description ?? (offlineNoData ? t('common.offline_no_data') : null)}</Text>
          </View>
          <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
            <View style={styles.buttonContent}>
              <Text style={styles.buttonText}>{t('common.backToList')}</Text>
            </View>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  closeButton: {
    position: 'absolute',
    right: 8,
    top: 10,
    zIndex: 99,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: 20,
  },
  contentContainer: {
    backgroundColor: '#f8f9fa',
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  contentText: {
    fontSize: 16,
    lineHeight: 24,
    color: '#333',
  },
  backButton: {
    backgroundColor: '#ccc',
    padding: 12,
    borderRadius: 8,
    width: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  buttonContent: {
    width: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  buttonText: {
    color: '#666',
    fontSize: 16,
    fontWeight: '500',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 20,
  },
  errorTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#666',
    marginBottom: 16,
  },
  errorMessage: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginBottom: 32,
  }
});

export default StopDetailScreen;
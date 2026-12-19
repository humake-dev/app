import React from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
} from 'react-native';

import { useTranslation } from 'react-i18next';
import { useRoute, useNavigation } from '@react-navigation/native';
import { useNotices } from './src/query/resources';
import { useApiQuery, useOfflineNoData } from './src/query/hooks';

const NoticeDetailScreen = () => {
  const { t } = useTranslation();
  const route = useRoute();
  const navigation = useNavigation();
  const noticeId = route.params?.id;

  const { notices } = useNotices();

  // 목록의 제목/날짜 + 상세 응답의 본문(content) 병합
  const listItem = notices.find((item: any) => String(item.id) === String(noticeId));

  const detailQuery = useApiQuery(noticeId ? `/notices/${noticeId}` : null);

  const notice = detailQuery.data
    ? { ...listItem, ...(detailQuery.data.notice ?? detailQuery.data) }
    : listItem ?? null;
  const loading = !!noticeId && !notice && detailQuery.isLoading;
  const offlineNoData = useOfflineNoData(detailQuery);

  if (loading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#007AFF" />
      </View>
    );
  }

  if (!notice) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorTitle}>
          {t('common.error')}
        </Text>

        <Text style={styles.errorMessage}>
          {t(offlineNoData ? 'common.offline_no_data' : 'notice.noData')}
        </Text>

        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.buttonText}>
            {t('common.backToList')}
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView style={styles.scrollView}>
        <View style={styles.content}>
          <View style={styles.contentContainer}>
            <Text style={styles.title}>
              {notice.title}
            </Text>

            <Text style={styles.contentText}>
              {notice.content ?? (offlineNoData ? t('common.offline_no_data') : null)}
            </Text>
          </View>

          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
          >
            <Text style={styles.buttonText}>
              {t('common.backToList')}
            </Text>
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
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 16,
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
  },
});

export default NoticeDetailScreen;

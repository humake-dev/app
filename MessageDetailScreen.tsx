import React, { useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { useRoute } from '@react-navigation/native';
import { useMessages } from './src/query/resources';
import { useApiQuery, useIsOnline, useOfflineNoData } from './src/query/hooks';
import { sendApi } from './src/query/queryClient';
import { formatDate } from './src/utils/helper';

const MessageDetailScreen = ({ navigation }) => {
  const { t } = useTranslation();
  const route = useRoute();
  const messageId = route.params?.id;

  const { messages } = useMessages();

  // 목록에 있는 기본 정보 (상세 응답 전/오프라인일 때 표시)
  const listItem = messages.find((item: any) => String(item.id) === String(messageId));

  const detailQuery = useApiQuery(messageId ? `/messages/${messageId}` : null);

  const message = detailQuery.data
    ? { ...listItem, ...detailQuery.data }
    : listItem ?? null;
  const loading = !message && detailQuery.isLoading;
  const offlineNoData = useOfflineNoData(detailQuery);

  // 읽음 처리 (오프라인이면 건너뛰고, 화면을 보는 중 연결되면 전송)
  const isOnline = useIsOnline();
  useEffect(() => {
    if (!messageId || !isOnline) return;
    sendApi({ url: `/messages/read/${messageId}` }).catch(error =>
      console.error('Error marking message read:', error),
    );
  }, [messageId, isOnline]);

  // 메시지 ID가 없을 때
  if (!messageId) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorTitle}>{t('common.error')}</Text>
        <Text style={styles.errorMessage}>{t('message.noMessage')}</Text>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Text style={styles.buttonText}>{t('common.backToList')}</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const goBackToList = () => {
    navigation.setParams({ refresh: true });
  };


  if (loading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#007AFF" />
      </View>
    );
  }

  if (!message) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorTitle}>{t('common.error')}</Text>
        <Text style={styles.errorMessage}>{t(offlineNoData ? 'common.offline_no_data' : 'message.noData')}</Text>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Text style={styles.buttonText}>{t('common.backToList')}</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView style={styles.scrollView}>
        <View style={styles.content}>
          <View style={styles.contentContainer}>
            <Text style={styles.date}>
              {formatDate(message.created_at)}
            </Text>
            <Text style={styles.title}>{message.title}</Text>
            <Text style={styles.contentText}>{message.content ?? (offlineNoData ? t('common.offline_no_data') : null)}</Text>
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
    flex: 1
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
  },
  closeButton: {
    position: 'absolute',
    right: 8,
    top: 10,
    zIndex: 99,
  },  
});

export default MessageDetailScreen;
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
import { useCounsels } from './src/query/resources';
import { useApiQuery, useOfflineNoData } from './src/query/hooks';
import { hideApiItem } from './src/query/queryClient';
import { ensureOnline } from './src/utils/offline';
import { formatDate } from './src/utils/helper';

const CounselDetailScreen = ({ navigation }) => {
  const { t } = useTranslation();
  const route = useRoute();
  const counselId = route.params?.id;
  const { counsels } = useCounsels();

  // 목록에 있는 기본 정보 (상세 응답 전/오프라인일 때 표시)
  const listItem = counsels.find((item: any) => String(item.id) === String(counselId));

  const counselQuery = useApiQuery(counselId ? `/counsels/${counselId}` : null);
  const counsel = counselQuery.data
    ? { ...listItem, ...counselQuery.data }
    : listItem ?? null;
  const loading = !counsel && counselQuery.isLoading;
  const offlineNoData = useOfflineNoData(counselQuery);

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
    '삭제 확인',
    '정말로 삭제하시겠습니까?',
    [
      {
        text: '취소',
        onPress: () => console.log('Cancel'),
        style: 'cancel',
      },
      {
        text: '확인',
        onPress: () => hideCounsel(),
      },
    ],
    { cancelable: true }
  );
};

  const hideCounsel = async () => {
    try {
      await hideApiItem({
        listUrl: '/counsels',
        listKey: 'counsel_list',
        id: counselId,
        hideUrl: `/counsels/hide/${counselId}`,
      });
      navigation.goBack();
    } catch (error) {
      console.error('Error hiding counsel:', error);
    }
  };


  if (loading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#007AFF" />
      </View>
    );
  }

  if (!counsel) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorTitle}>{t('common.error')}</Text>
        <Text style={styles.errorMessage}>{t(offlineNoData ? 'common.offline_no_data' : 'counsel.noData')}</Text>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Text style={styles.buttonText}>{t('common.backToList')}</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Ionicons 
          name="close-circle" 
          size={24} 
          color="#666"
          style={styles.closeButton}
          onPress={showConfirm}
        />
      </View>
<ScrollView style={styles.scrollView}>
  <View style={styles.content}>
    
    {/* 질문 */}
    <View style={styles.contentContainer}>
      <Text style={styles.date}>
        {formatDate(counsel.created_at)}
      </Text>

      <Text style={styles.contentText}>
        {counsel.content?.content ?? (offlineNoData ? t('common.offline_no_data') : null)}
      </Text>
    </View>

    {/* 답변 */}
    {counsel.response ? (
      <View style={styles.responseContainer}>
        <View style={styles.responseHeader}>
          <Ionicons name="chatbubble-ellipses" size={18} color="#2e7d32" />
          <Text style={styles.responseTitle}>{t('counsel.response')}</Text>
        </View>

        <Text style={styles.responseText}>
          {counsel.response.content}
        </Text>

        <Text style={styles.responseDate}>
          {formatDate(counsel.response.created_at)}
        </Text>
      </View>
    ) : null}

    <TouchableOpacity
      style={styles.backButton}
      onPress={() => navigation.goBack()}
    >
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
  date: {
    fontSize: 14,
    color: '#666',
    alignSelf: 'flex-end',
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
responseContainer: {
  marginTop: 5,
  marginBottom: 20,
  padding: 16,
  backgroundColor: "#f3f9f4",
  borderRadius: 10,
  borderLeftWidth: 4,
  borderLeftColor: "#4caf50"
},

responseHeader: {
  flexDirection: "row",
  alignItems: "center",
  marginBottom: 8
},

responseTitle: {
  marginLeft: 6,
  fontWeight: "bold",
  fontSize: 16,
  color: "#2e7d32"
},

responseText: {
  fontSize: 15,
  lineHeight: 22,
  color: "#333"
},

responseDate: {
  marginTop: 10,
  fontSize: 12,
  color: "#888",
  textAlign: "right"
}  
});

export default CounselDetailScreen;
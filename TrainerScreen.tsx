import React from 'react';
import {
  View,
  ScrollView,
  TouchableOpacity,
  Text,
  FlatList,
  RefreshControl,
  StyleSheet
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTrainers } from './src/query/resources';
import TrainerImage from './src/components/TrainerImage';

const TrainerScreen = ({ navigation }) => {
  const { t } = useTranslation();
  const {
    trainers,
    loading,
    offlineNoData,
    refreshing,
    refreshTrainers,
  } = useTrainers();

  if (loading) {
    return (
      <View style={styles.screenContainer}>
        <Text>Loading trainers...</Text>
      </View>
    );
  }

  const renderTrainerItem = ({ item }) => {
    return (
      <TouchableOpacity 
        onPress={() => {
          navigation.navigate('TrainerDetail', { id: item.id });
        }} 
        style={styles.trainerItem}
      >
        <TrainerImage item={item} containerStyle={styles.trainerImageContainer} />
        <View style={styles.trainerInfo}>
          <Text style={styles.trainerName}>{item.name}</Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={{ flex: 1 }}>
      <FlatList
        data={trainers}
        renderItem={renderTrainerItem}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={styles.trainerList}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={refreshTrainers}
          />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.noTrainersText}>{t(offlineNoData ? 'common.offline_no_data' : 'trainer.no_items')}</Text>
          </View>
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  screenContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 0,
  },
  trainerList: {
    padding: 8,
  },
  trainerItem: {
    flexDirection: 'row',
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#ccc',
    marginBottom: 8,
  },
  trainerImageContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    marginRight: 12,
    overflow: 'hidden',
  },
  trainerImage: {
    width: '100%',
    height: '100%',
  },
  trainerInfo: {
    flex: 1,
    justifyContent: 'center',
  },
  trainerName: {
    fontSize: 16,
    color: '#333',
  },
  emptyContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  noTrainersText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginTop: 20,
  },
});

export default TrainerScreen;
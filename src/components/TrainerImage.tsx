import React from 'react';
import { Image, StyleSheet, TouchableOpacity, View } from 'react-native';
import Lightbox from 'react-native-lightbox-v2';
import { buildBlobImageUrl } from '../utils/image';
import RemoteImage from './RemoteImage';

interface TrainerImageProps {
  item: {
    branch_id?: string | number;
    picture_url?: string | null;
    picture?: { picture_url?: string | null } | null;
    name?: string;
  };
  resizeMode?: 'cover' | 'contain' | 'stretch' | 'center' | 'auto';
  containerStyle?: object;
  imageStyle?: object;
  showLightbox?: boolean;
}

const TrainerImage = ({ 
  item, 
  resizeMode = 'cover', 
  containerStyle, 
  imageStyle, 
  showLightbox = false 
}: TrainerImageProps) => {
  // SQLite 데이터는 picture_url, API 응답은 picture.picture_url 형태
  const imageUrl = buildBlobImageUrl('employee', item.branch_id, item);

  if (!imageUrl) {
    return (
      <View style={[styles.defaultImageContainer, containerStyle]}>
        <Image
          source={require('../../assets/photo_none.gif')}
          style={[{ width: '100%', height: '100%' }, imageStyle]}
          resizeMode="cover"
        />
      </View>
    );
  }

  return (
    <TouchableOpacity 
      activeOpacity={showLightbox ? 0.9 : 1}
      style={[styles.imageContainer, containerStyle]}
    >
      {showLightbox ? (
        <Lightbox 
          activeProps={{
            style: [styles.lightboxImage, imageStyle]
          }}
        >
          <RemoteImage
            uri={imageUrl}
            style={[{ width: '100%', height: '100%' }, imageStyle]}
            resizeMode={resizeMode}
          />
        </Lightbox>
      ) : (
        <RemoteImage
          uri={imageUrl}
          style={[{ width: '100%', height: '100%' }, imageStyle]}
          resizeMode={resizeMode}
        />
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  defaultImageContainer: {
    width: '100%',
    height: '100%',
  },
  imageContainer: {
    width: '100%',
    height: '100%',
    overflow: 'hidden',
  },
  lightboxImage: {},
});

export default TrainerImage;

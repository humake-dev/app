import React, { useState } from 'react';
import { Image, StyleSheet, TouchableOpacity, View } from 'react-native';
import Lightbox from 'react-native-lightbox-v2';

interface TrainerImageProps {
  item: {
    branch_id?: string;
    picture_url?: string;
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
  const [hasError, setHasError] = useState(false);

  const imageUrl = `https://humake.blob.core.windows.net/humake/employee/${item.branch_id}/${item.picture_url}`;

  if (!item.picture_url && !hasError) {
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
      {showLightbox && item.picture_url ? (
        <Lightbox 
          activeProps={{
            style: [styles.lightboxImage, imageStyle]
          }}
        >
          <Image
            source={{
              uri: imageUrl,
              cache: 'reload',
            }}
            style={[{ width: '100%', height: '100%' }, imageStyle]}
            resizeMode={resizeMode}
            onError={(error) => {
              console.log('Trainer image error:', error.nativeEvent);
              setHasError(true);
            }}
          />
        </Lightbox>
      ) : (
        <Image
          source={{
            uri: imageUrl,
            cache: 'reload',
          }}
          style={[{ width: '100%', height: '100%' }, imageStyle]}
          resizeMode={resizeMode}
          onError={(error) => {
            console.log('Trainer image error:', error.nativeEvent);
            setHasError(true);
          }}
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

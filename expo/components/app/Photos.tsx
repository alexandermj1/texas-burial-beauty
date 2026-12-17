import { Image } from "expo-image";
import { useState } from "react";
import { FlatList, Text, useWindowDimensions, View } from "react-native";

import { READABLE_WIDTH } from "@/lib/layout";
import { brand } from "@/lib/theme";

/** The grounds, edge to edge; swipe for the next photograph. */
export function Photos({ photos, height, name }: { photos: { url: string; caption: string }[]; height: number; name: string }) {
  const { width: screen } = useWindowDimensions();
  const width = Math.min(screen, READABLE_WIDTH);
  const [index, setIndex] = useState(0);
  if (!photos.length) return null;
  return (
    <View style={{ height }}>
      <FlatList horizontal pagingEnabled data={photos} keyExtractor={p => p.url} showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={e => setIndex(Math.round(e.nativeEvent.contentOffset.x / width))}
        renderItem={({ item }) => <Image source={{ uri: item.url }} style={{ width, height }} contentFit="cover" accessibilityLabel={item.caption} />} />
      <View pointerEvents="none" className="absolute bottom-item left-margin rounded-full px-item py-[5px]" style={{ backgroundColor: brand.scrim }}>
        <Text className="text-[12px] font-medium" style={{ color: brand.nightInk }}>{name} grounds · {index + 1} of {photos.length}</Text>
      </View>
    </View>
  );
}

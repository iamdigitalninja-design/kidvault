import { View, Text, TextInput, FlatList, ActivityIndicator, Pressable } from 'react-native';
import { useState, useCallback } from 'react';
import { useRouter } from 'expo-router';
import VideoCard from '../../components/VideoCard';
import VoiceSearchButton from '../../components/VoiceSearchButton';
import api from '../../services/api';

export default function SearchScreen() {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);

  const handleSearch = useCallback(async () => {
    const q = query.trim();
    if (!q) return;

    setLoading(true);
    setSearched(true);

    try {
      const { data } = await api.get('/search', { params: { q } });
      setResults(data.results || []);
    } catch (error) {
      console.error('Search failed:', error.message);
      setResults([]);
    } finally {
      setLoading(false);
    }
  }, [query]);

  const handleVideoPress = useCallback((youtubeId) => {
    router.push(`/player/${youtubeId}`);
  }, [router]);

  const renderVideo = useCallback(({ item }) => (
    <VideoCard video={item} onPress={handleVideoPress} />
  ), [handleVideoPress]);

  return (
    <View className="flex-1 bg-white">
      {/* Search bar */}
      <View className="flex-row items-center px-4 py-2 gap-2">
        <View className="flex-1 flex-row items-center bg-[#F2F2F2] rounded-full px-4 h-10">
          <Text className="mr-2 text-[#909090]">🔍</Text>
          <TextInput
            className="flex-1 text-base text-[#0F0F0F]"
            placeholder="Search"
            placeholderTextColor="#909090"
            value={query}
            onChangeText={setQuery}
            onSubmitEditing={handleSearch}
            returnKeyType="search"
            autoCorrect={false}
          />
          {query.length > 0 && (
            <Pressable onPress={() => { setQuery(''); setResults([]); setSearched(false); }}>
              <Text className="text-[#606060] text-lg ml-2">✕</Text>
            </Pressable>
          )}
        </View>
        <VoiceSearchButton onPress={() => {
          // Voice search placeholder — requires dev build with expo-speech-recognition
          console.log('Voice search not yet available');
        }} />
      </View>

      {/* Results */}
      {loading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#FF0000" />
        </View>
      ) : searched && results.length === 0 ? (
        <View className="flex-1 items-center justify-center px-8">
          <Text className="text-5xl mb-4">🔍</Text>
          <Text className="text-lg text-[#606060] text-center">
            No videos found for "{query}"
          </Text>
        </View>
      ) : (
        <FlatList
          data={results}
          renderItem={renderVideo}
          keyExtractor={(item) => item.youtube_id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 16 }}
        />
      )}
    </View>
  );
}

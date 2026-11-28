import AsyncStorage from '@react-native-async-storage/async-storage';
export const KEY='lockin-native-v1';
export const initial={name:'',goals:[],main:null,log:[],points:0,freezes:2,frozen:[],lastFreezeMonth:'',questions:['What is your main goal right now?','What is one thing you can do today to get closer to it?','Is scrolling helping you reach that goal?'],theme:'dark',palette:'aurora',checkin:'20:00'};
export async function loadData(){const raw=await AsyncStorage.getItem(KEY);return raw?{...initial,...JSON.parse(raw)}:initial;}
export function saveData(data:typeof initial){return AsyncStorage.setItem(KEY,JSON.stringify(data));}

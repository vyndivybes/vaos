export const REFERENCE_MOULDS=Object.freeze({
 'M-ROAD-R3':{uses:38,inspection:'Inspection due in 12 reference shifts'},
 'M-GRAVEL-R2':{uses:23,inspection:'Inspection due in 7 reference shifts'}
});

const PRACTICE_STORAGE_KEY='vaos-factory-operations-practice-v1';
export function readFactoryPractice(storage){
 const records=JSON.parse(storage.getItem(PRACTICE_STORAGE_KEY)??'{}');
 if(!records||typeof records!=='object'||Array.isArray(records))throw Error('Invalid factory practice records');
 return records;
}
export function writeFactoryPractice(storage,key,value){
 const records=readFactoryPractice(storage);
 records[key]=value;
 storage.setItem(PRACTICE_STORAGE_KEY,JSON.stringify(records));
 return records;
}
export function requestMouldInspection(storage,mould){
 if(!Object.hasOwn(REFERENCE_MOULDS,mould))throw Error('Unknown reference mould');
 return writeFactoryPractice(storage,'tool:'+mould,{request:'Inspection requested in scenario'});
}

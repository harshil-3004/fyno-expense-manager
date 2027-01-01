import { Platform } from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { generateCSV } from './generators/csvGenerator';
import { generatePDF } from './generators/pdfGenerator';

export const exportTransactions = async (
  transactions,
  format,
  summary,
  options,
  currency,
  budgets = [],
  customFilename = '',
  actionType = 'share' // 'share' | 'save'
) => {
  try {
    const dateStr = new Date().toISOString().split('T')[0];
    const cleanCustom = customFilename
      ? customFilename.replace(/[^a-zA-Z0-9_-]/g, '_')
      : '';
    const baseName = cleanCustom || `Fyno_Financial_Report_${dateStr}`;
    const filename = baseName.endsWith(`.${format}`)
      ? baseName
      : `${baseName}.${format}`;

    // Web Platform Handling: Trigger browser download directly
    if (Platform.OS === 'web') {
      let blobUrl = '';
      if (format === 'csv') {
        const csvString = generateCSV(transactions, options);
        const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
        blobUrl = URL.createObjectURL(blob);
      } else if (format === 'pdf') {
        const fileUri = await generatePDF(
          transactions,
          summary,
          options,
          currency,
          budgets
        );
        if (fileUri !== 'web-print') {
          blobUrl = fileUri;
        }
      }
      if (blobUrl) {
        const link = document.createElement('a');
        link.href = blobUrl;
        link.setAttribute('download', filename);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      }
      return { success: true, filename };
    }

    // Mobile Platform Handling
    let fileUri = '';

    if (format === 'csv') {
      const csvString = generateCSV(transactions, options);
      fileUri = FileSystem.cacheDirectory + filename;
      await FileSystem.writeAsStringAsync(fileUri, csvString, {
        encoding: 'utf8',
      });
    } else if (format === 'pdf') {
      const tempPdfUri = await generatePDF(
        transactions,
        summary,
        options,
        currency,
        budgets
      );

      // Copy to cache directory with EXACT custom filename
      const namedPdfUri = FileSystem.cacheDirectory + filename;
      try {
        await FileSystem.copyAsync({
          from: tempPdfUri,
          to: namedPdfUri,
        });
        fileUri = namedPdfUri;
      } catch (copyErr) {
        fileUri = tempPdfUri;
      }
    } else {
      throw new Error(`Unsupported format: ${format}`);
    }

    // Direct Device Save to Document Directory
    const persistentDocUri = FileSystem.documentDirectory + filename;
    try {
      await FileSystem.copyAsync({
        from: fileUri,
        to: persistentDocUri,
      });
    } catch (saveErr) {
      console.warn('Could not copy to document directory:', saveErr);
    }

    // Action handling: Share vs Direct Save
    if (actionType === 'save') {
      // Android Storage Access Framework allow picking folder directly
      let userSelectedFolder = false;
      if (Platform.OS === 'android' && FileSystem.StorageAccessFramework) {
        try {
          const permissions =
            await FileSystem.StorageAccessFramework.requestDirectoryPermissionsAsync();
          if (permissions.granted) {
            const mime = format === 'csv' ? 'text/csv' : 'application/pdf';
            const createdFileUri =
              await FileSystem.StorageAccessFramework.createFileAsync(
                permissions.directoryUri,
                filename,
                mime
              );
            const content = await FileSystem.readAsStringAsync(fileUri, {
              encoding: FileSystem.EncodingType.Base64,
            });
            await FileSystem.StorageAccessFramework.writeAsStringAsync(
              createdFileUri,
              content,
              { encoding: FileSystem.EncodingType.Base64 }
            );
            userSelectedFolder = true;
          }
        } catch (safErr) {
          console.warn('SAF error, fallback to sharing:', safErr);
        }
      }

      if (!userSelectedFolder && (await Sharing.isAvailableAsync())) {
        await Sharing.shareAsync(fileUri, {
          mimeType: format === 'csv' ? 'text/csv' : 'application/pdf',
          dialogTitle: `Save ${filename} to Device`,
          UTI: format === 'csv' ? 'public.comma-separated-values-text' : 'com.adobe.pdf',
        });
      }
    } else {
      // Share action
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(fileUri, {
          mimeType: format === 'csv' ? 'text/csv' : 'application/pdf',
          dialogTitle: `Share ${filename}`,
          UTI: format === 'csv' ? 'public.comma-separated-values-text' : 'com.adobe.pdf',
        });
      } else {
        throw new Error('Sharing is not available on this device');
      }
    }

    return { success: true, filename, savedPath: persistentDocUri };
  } catch (error) {
    console.error('Export Error:', error);
    return { success: false, error: error.message };
  }
};

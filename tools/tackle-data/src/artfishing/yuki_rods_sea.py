# Yuki 2027 · καλάμια θάλασσας εκτός surf 3 τεμαχίων (σελ. 63-111 του PDF), 2/12/2026.
# Telesurf (63-65), boat adjustable (66-67), boat fishing (68-77), egi (79-83), Nuba (84-103), spinning (105-111).
# Οι γραμμές βγήκαν με εξαγωγή κειμένου (πίνακες «Ref./Length» και μπλοκ «LENGTH: … W: … SECTIONS … CL … ACTION»).
# Μετά διορθώθηκαν με το χέρι, σελίδα-σελίδα, πάνω στην εικόνα της σελίδας. Όπου ο κατάλογος δεν δίνει τιμή, μένει κενή.
# Χωρίς φωτογραφίες (κάθετες λωρίδες καλαμιών).
# (ref, σειρά, μήκος m, βάρος g, κομμάτια, κλειστό, action, CW/κλάση, νήμα, tech)
import re, json, sys
R = [
 ('CSSTML42', 'Saikou Telesurf ML', '4,20', 427.0, '4', 140.0, 'ML', '130GR', None, 'any'),
 ('CSSTMH42', 'Saikou Telesurf MH', '4,20', 443.0, '4', 140.0, 'MH', '180gr', None, 'any'),
 ('CSSTHH42', 'Saikou Telesurf HH', '4,20', None, '4', 140.0, 'HH', '250 gr', None, 'any'),
 ('CSSTB40', 'Saikou Telesurf Beach', '4,00', 336.0, '4', 140.0, 'L', '100GR', None, 'any'),
 ('CSRP54', 'Rocha Power', '5,40', 564.0, '5', 120.0, 'MH', '28-200gr', None, 'any'),
 ('CSMR40', 'Marmara', '4,00', 172.0, '4+2', 145.0, 'MH-LIFT UP 3KG', '30-100 GR', None, 'any'),
 ('CSMR45', 'Marmara', '4,50', 206.0, '4+2', 145.0, 'MH-LIFT UP 3KG', '30-100 GR', None, 'any'),
 ('CSMR50', 'Marmara', '5,00', 207.0, '5+2', 146.0, 'MH-LIFT UP 3KG', '30-100 GR', None, 'any'),
 ('CSAT45', 'Atalaia Flot', '4,50', 391.0, None, 142.0, 'POWER UP 4KG', '100-220GR', None, 'any'),
 ('CSAT54', 'Atalaia Flot', '5,40', 678.0, '5', 120.0, 'POWER UP 4KG', '100-220GR', None, 'any'),
 ('CSSMF42', 'Smaya Telesurf F', '4,20', 480.0, '6', 100.0, 'M', '150 gr', None, 'any'),
 ('CSSMF45', 'Smaya Telesurf F', '4,50', 570.0, '6', 100.0, 'M', '150 gr', None, 'any'),
 ('CSSMM42', 'Smaya Telesurf', '4,20', 505.0, '6', 149.0, 'M', '150 gr', None, 'any'),
 ('CAAR34', 'Arkano', '3,75-4,50', 268.0, '4', 138.0, 'HH', '100-300 gr', None, 'bottom'),
 ('CANA34', 'Narita', '3,00-4,00', 270.0, '4', 130.0, 'HH', '100-300 gr', None, 'bottom'),
 ('CANM24H', 'Neox Multitip H', '2,40', 255.0, '2 + 2 TIPS', 125.0, 'HH', '50-300gr', None, 'bottom'),
 ('CANM27H', 'Neox Multitip H', '2,70', 278.0, '2 + 2 TIPS', 125.0, 'HH', '50-300gr', None, 'bottom'),
 ('CANM30H', 'Neox Multitip H', '3,00', 300.0, '2 + 2 TIPS', 146.0, 'HH', '50-300gr', None, 'bottom'),
 ('CANM35H', 'Neox Multitip H', '3,50', 368.0, '3 + 2 TIPS', 120.0, 'HH', '50-300gr', None, 'bottom'),
 ('CANP24', 'Neox Multitip H Plus', '2,40', 245.0, '2 + 2 TIPS', 125.0, 'HH', '100-500gr', None, 'bottom'),
 ('CANP27', 'Neox Multitip H Plus', '2,70', 268.0, '2 + 2 TIPS', 125.0, 'HH', '100-500gr', None, 'bottom'),
 ('CANP30', 'Neox Multitip H Plus', '3,00', 285.0, '2 + 2 TIPS', 145.0, 'HH', '100-500gr', None, 'bottom'),
 ('CANP35', 'Neox Multitip H Plus', '3,50', 340.0, '3 + 2 TIPS', 120.0, 'HH', '100-500gr', None, 'bottom'),
 ('CAEM21', 'EVO Multitip H', '2,10', 234.0, '2+2 tips', 120.0, 'HH', '50-300gr', None, 'bottom'),
 ('CAEM24', 'EVO Multitip H', '2,40', 259.0, '2+2 tips', 125.0, 'HH', '50-300gr', None, 'bottom'),
 ('CAEM27', 'EVO Multitip H', '2,70', 295.0, '2+2 tips', 140.0, 'HH', '50-300gr', None, 'bottom'),
 ('CAEM30', 'EVO Multitip H', '3,00', 329.0, '2+2 tips', 155.0, 'HH', '50-300gr', None, 'bottom'),
 ('CASM21', 'Saikou Multitip', '2,10', 265.0, '2 + 2 TIPS', 125.0, 'HH', '50-300gr', None, 'bottom'),
 ('CASM24', 'Saikou Multitip', '2,40', 265.0, '2 + 2 TIPS', 125.0, 'HH', '50-300gr', None, 'bottom'),
 ('CASM27', 'Saikou Multitip', '2,70', 289.0, '2 + 2 TIPS', 125.0, 'HH', '50-300gr', None, 'bottom'),
 ('CASM30', 'Saikou Multitip', '3,00', 315.0, '2 + 2 TIPS', 145.0, 'HH', '50-300gr', None, 'bottom'),
 ('CABS21', 'Sargus Boat', '2,10', 137.0, '2', 110.0, 'MH', '30-100gr', None, 'bottom'),
 ('CABS24', 'Sargus Boat', '2,40', 139.0, '2', 126.0, 'MH', '30-100gr', None, 'bottom'),
 ('CABS27', 'Sargus Boat', '2,70', 143.0, '2', 142.0, 'MH', '30-100gr', None, 'bottom'),
 ('CABS30', 'Sargus Boat', '3,00', 160.0, '2', 155.0, 'H', '30-150gr', None, 'bottom'),
 ('CAPD27', 'Peche Dorade', '2,70', 291.0, '2 + 3 TIPS', 141.0, 'HH', '50-300 gr', None, 'bottom'),
 ('CAPD33', 'Peche Dorade', '3,30', None, '2 + 3 TIPS', 141.0, 'HH', '50-300 gr', None, 'bottom'),
 ('CADK27', 'Dokku', '2,70', 104.0, '3 + 4 TIPS', 141.0, 'HH', '80-350gr', None, 'bottom'),
 ('CADK35', 'Dokku', '3,50', 158.0, '3 + 4 TIPS', 165.0, 'HH', '80-350gr', None, 'bottom'),
 ('CAAS25', 'Astrid', '2,50', 105.0, '2 + 2 TIP', 102.0, 'H', '100-200 gr', None, 'bottom'),
 ('CAAS30', 'Astrid', '3,00', 128.0, '2 + 2 TIP', 122.0, 'H', '100-200 gr', None, 'bottom'),
 ('CAAS35', 'Astrid', '3,50', 153.0, '2 + 2 TIP', 152.0, 'H', '100-200 gr', None, 'bottom'),
 ('CACN24', 'La Canebiere', '2,40', 205.0, '2+2 tips', 98.0, None, None, None, 'bottom'),
 ('CACN27', 'La Canebiere', '2,70', 239.0, '2+2 tips', 110.0, None, None, None, 'bottom'),
 ('CACN30', 'La Canebiere', '3,00', 259.0, '2+2 tips', 128.0, None, None, None, 'bottom'),
 ('CASH18', 'Surume Heavy', '1,80', 155.0, '3', 72.0, 'Power-Up 5 kg', None, None, 'bottom'),
 ('CASH21', 'Surume Heavy', '2,10', 173.0, '3', 87.0, 'Power-Up 5 kg', None, None, 'bottom'),
 ('CASH24', 'Surume Heavy', '2,40', 196.0, '3', 102.0, 'Power-Up 5 kg', None, None, 'bottom'),
 ('CAGD25', 'Gaudi', '2,5', 144.0, '4', 109.0, 'MH', '120gr', None, 'bottom'),
 ('CAGD30', 'Gaudi', '3', 217.0, '4', 109.0, 'MH', '120gr', None, 'bottom'),
 ('CAGD35', 'Gaudi', '3,5', 191.0, '4', 109.0, 'MH', '120gr', None, 'bottom'),
 ('CAGM30', 'Gaudi Multi-tip', '3', 193.3, '3+2 TIPS', 106.5, 'MH', '120gr', None, 'bottom'),
 ('CAGM35', 'Gaudi Multi-tip', '3,5', 228.2, '3+2 TIPS', 109.5, 'MH', '120gr', None, 'bottom'),
 ('CAGM40', 'Gaudi Multi-tip', '4', 274.1, '3+2 TIPS', 128.0, 'MH', '120gr', None, 'bottom'),
 ('CAM130', 'Saikou Max 1', '3,00', 258.0, '3', 120.0, 'MH', '30-120gr', None, 'bottom'),
 ('CAM135', 'Saikou Max 1', '3,50', 280.0, '4', 136.0, 'MH', '30-120gr', None, 'bottom'),
 ('CAM140', 'Saikou Max 1', '4,00', 285.0, '4', 145.0, 'MH', '30-120gr', None, 'bottom'),
 ('CANM35', 'Neox Max Top', '3,5', 245.0, '4', 136.0, 'MH', '40-150gr', None, 'bottom'),
 ('CAME23', 'Magna EVO', '2,31', 480.0, '1', 165.0, 'MH', '20lb-30lb', None, 'troll'),
 ('CAMZ16A', 'Max Z Boat', '1,65', 480.0, '1', 165.0, 'L', '16lb-20lb', None, 'troll'),
 ('CAMZ16B', 'Max Z Boat', '1,65', 495.0, '1', 165.0, 'M', '20lb-30lb', None, 'troll'),
 ('CAMZ16C', 'Max Z Boat', '1,70', 515.0, '1', 170.0, 'M', '20lb-30lb', None, 'troll'),
 ('CAMZ16D', 'Max Z Boat', '1,70', 518.0, '1', 170.0, 'MH', '50lb-80lb', None, 'troll'),
 ('CATB20L', 'Toya Boat', '2,00', 377.0, '1', 205.0, 'L', '6-12LB', None, 'troll'),
 ('CATB20ML', 'Toya Boat', '2,00', 374.0, '1', 205.0, 'ML', '12-20LB', None, 'troll'),
 ('CATB20M', 'Toya Boat', '2,00', 266.0, '1', 200.0, 'M', '20-30LB', None, 'troll'),
 ('CATB18MH', 'Toya Boat Tuna', '1,85', None, '1', None, 'MH', '30-50LB', None, 'troll'),
 ('CACR21', 'Craft Boat', '2,10', 282.0, '2', 110.0, 'MH', '100-200gr', None, 'bottom'),
 ('CACR24', 'Craft Boat', '2,40', 340.0, '2', 125.5, 'MH', '100-200gr', None, 'bottom'),
 ('CAKB16', 'Kefi Boat', '1,65', 281.8, '2', 117.0, 'H', '100-250gr', None, 'bottom'),
 ('CAKB18', 'Kefi Boat', '1,80', 279.8, '2', 128.0, 'H', '100-250gr', None, 'bottom'),
 ('CJNTK21', 'Nuba Tank', '2,18', 498.0, '1+Handle', '1,76mt', None, '250gr', 'PE12', 'jig'),
 ('CJNO24', 'Nuba Osaka', '2,40', 414.0, '1 + Handle', '1,76mt', 'H', '100-300gr', 'PE3-PE5', 'jig'),
 ('CJNPP24', 'Nuba Popping', '2,40', 365.0, '1 + Handle', '1,80mt', None, '50-160gr lures', 'PE3-PE5', 'pop'),
 ('CJNSP24', 'Nuba Spinning', '2,40', 315.0, '1 + Handle', '1,80mt', None, '40-100gr lures', 'PE2-PE5', 'cast'),
 ('CJBN18', 'Bulldozer Nuba', '1,80', 375.0, '1', '1,80mt', None, '90-240gr lures, up to 500 g live bait', 'PE2-PE5', 'jig'),
 ('CJBNP24', 'Bulldozer Nuba Popping', '2,40', 331.0, '1+handle', '1,80mt', None, '130-150LB', 'PE3-PE5', 'pop'),
 ('CJBNP24HH', 'Bulldozer Nuba Popping HH', '2,40', 331.0, '1+handle', '1,80mt', 'HH', '150LB', 'PE6-PE10', 'pop'),
 ('CJBNSC21', 'Bulldozer Nuba Slow Casting', '2,10', 328.0, '1', '2,10mt', 'H', '90-200gr jigs', 'PE2-PE5', 'slow'),
 ('CJSN18C', 'Slim Nuba Casting', '1,80', 235.0, '1', '1,80mt', None, '80-200gr', 'PE2-PE3', 'jig'),
 ('CJSN21C', 'Slim Nuba Casting', '2,10', 400.0, '1', '2,10mt', None, '240 gr', 'PE2-PE3', 'jig'),
 ('CJSN18S', 'Slim Nuba Spinning', '1,80', 270.0, '1', '1,80mt', None, '80-200gr', 'PE2-PE3', 'cast'),
 ('CJSN21S', 'Slim Nuba Spinning', '2,10', 300.0, '1', '2,10mt', None, '240gr', 'PE2-PE3', 'cast'),
 ('CJNE21C', 'Nuba Equo Slow Casting', '2,10', 332.0, '1', '2,10mt', None, '90-200gr', 'PE2-PE4', 'slow'),
 ('CJNU16', 'Nuba', '1,60', 253.0, '1', '1,60mt', None, '90-240gr lures, up to 500 g live bait', 'PE3-PE5', 'jig'),
 ('CJNU18', 'Nuba', '1,80', 336.0, '1', '1,80mt', None, '90-240gr lures, up to 500 g live bait', 'PE3-PE5', 'jig'),
 ('CJNU21', 'Nuba', '2,10', 344.0, '1', '2,10mt', None, '90-240gr lures, up to 500 g live bait', 'PE3-PE5', 'jig'),
 ('CJNL18', 'Nuba Light', '1,80', 337.0, '1', '1,80mt', None, '80-200gr lures', 'PE3-PE5', 'jig'),
 ('CJNC18', 'Nuba Casting', '1,80', 355.0, '1', '1,80mt', None, '80-200gr lures', 'PE3-PE5', 'jig'),
 ('CJNC21', 'Nuba Casting', '2,10', 399.0, '1', '2,10mt', None, '80-200gr lures', 'PE3-PE5', 'jig'),
 ('CJNS21J', 'Nuba Slow Jigging', '2,10', 330.0, '1', '2,10mt', None, '90-200gr lures', 'PE2-PE3', 'slow'),
 ('CJNS21C', 'Nuba Slow Cast', '2,10', 355.0, '1', '2,10mt', None, '90-200gr lures', 'PE2-PE3', 'slow'),
 ('CJNES18C', 'Nuba Extra Slow Cast', '1,80', 335.0, '1', '1,80m', None, '30-50Lb', 'PE2-PE3', 'slow'),
 ('CJNES21C', 'Nuba Extra Slow Cast', '2,10', 355.0, '1', '2,10m', None, '30-50Lb', 'PE2-PE3', 'slow'),
 ('CJNI18', 'Nuba Inchiku', '1,80', 242.0, '1', '1,80m', None, '90-240gr lures, up to 500 g live bait', 'PE1,5-PE3', 'jig'),
 ('CJNFC18C', 'Nuba Float Casting', '1,80', 305.0, '1', '1,80mt', None, '30-100gr lures, up to 150 g clonk teasers', 'PE3-PE5', 'cast'),
 ('CJNFC18S', 'Nuba Float Spinning', '1,80', 295.0, '1', '1,80mt', None, '30-100gr lures, up to 150 g clonk teasers', 'PE3-PE5', 'cast'),
 ('CJNT23ML', 'Nuba Travel', '2,30', 349.0, '3', '86cm', None, '12-20lb', 'PE1-PE3', 'any'),
 ('CJNT23M', 'Nuba Travel', '2,30', 350.0, '3', '86cm', None, '30-50Lb', 'PE2-PE4', 'any'),
 ('CJNT23H', 'Nuba Travel', '2,30', 350.0, '3', '86cm', None, '50-80Lb', 'PE3-PE5', 'any'),
 ('CJNE16', 'Nuba Extreme', '1,65', 286.0, '1+Handle', '1,28mt', None, '50-80Lb', None, 'troll'),
 ('CJNEH17', 'Nuba Extreme H', '1,70', 378.0, '1+Handle', '1,32mt', None, '80-130Lb', None, 'troll'),
 ('CJNE18SL', 'Nuba Extreme Sensitive Light', '1,80', 333.0, '1+Handle', '1,39mt', None, '50Lb', None, 'troll'),
 ('CJNEL18', 'Nuba Extreme L', '1,80', 312.0, '1+Handle', '1,39mt', None, '30-50Lb', None, 'troll'),
 ('CJNST21', 'Nuba Slow Trolling', '2,10', 520.0, '1', '2,10mt', None, '12-20Lb', 'PE2-PE4', 'troll'),
 ('CJNSL21', 'Nuba Slow Trolling Light', '2,10', 510.0, '1', '2,10mt', None, '6-15Lb', 'PE1-PE3', 'troll'),
 ('CJND17', 'Deep Nuba', '1,70', 378.0, '1+Handle', '1,32mt', None, '130-150Lb', None, 'bottom'),
 ('CJND19', 'Deep Nuba', '1,98', 450.0, '1+Handle', '1,54mt', None, '130-150Lb', None, 'bottom'),
 ('CJND19M', 'Deep Nuba', '2,30', 805.0, '1+1Handle', '1,98mt', None, '30-50Lb', None, 'bottom'),

 # egi (σελ. 79, 81, 83)
 ('CANSE26', 'Nuba Egi', '2,59', 190.0, '2', 142.0, None, 'EGI 2,5-3,5', 'PE0,4-PE1', 'egi'),
 ('CAKZ25E', 'Ken Sei Z Egi', '2,50', 120.0, '2', 128.0, None, 'EGI 1,8-3,5', 'PE0,4-PE1', 'egi'),
 ('CAKT20', 'Ken Sei Z Tip Run', '2,00', 107.0, '2', 105.0, None, 'EGI 1,8-3,5', 'PE0,4-PE1', 'egi'),
 ('CAKW18', 'Kawaii', '1,82', 135.0, '2', 95.0, 'Power-Up 5 kg', '18-140gr', 'PE0,4-PE1', 'egi'),
 ('CAKW21', 'Kawaii', '2,10', 159.0, '2', 110.0, 'Power-Up 5 kg', '18-140gr', 'PE0,4-PE1', 'egi'),
 ('CAKW24', 'Kawaii', '2,40', None, '2', None, 'Power-Up 5 kg', '18-140gr', 'PE0,4-PE1', 'egi'),
 ('CAKW27', 'Kawaii', '2,70', None, '2', None, 'Power-Up 5 kg', '18-140gr', 'PE0,4-PE1', 'egi'),
 ('CASK23', 'Seikaku EVO', '2,30', 167.0, '2', 121.0, 'EGI 2,5-3,5', '100-200gr', 'PE0,4-PE1', 'egi'),
 ('CAST20', 'Seikaku EVO Tip Run', '2,00', 147.0, '2', 105.0, 'EGI 2,5-3,5', '20-80gr lures', 'PE0,4-PE1', 'egi'),
 ('CARV18', 'Revel Egi Travel', '1,80', 168.0, '3', 72.0, 'Power-Up 5 kg', None, 'PE0,4-PE1', 'egi'),
 ('CARV21', 'Revel Egi Travel', '2,10', 185.0, '3', 87.0, 'Power-Up 5 kg', None, 'PE0,4-PE1', 'egi'),
 ('CARV24', 'Revel Egi Travel', '2,40', 210.0, '3', 102.0, 'Power-Up 5 kg', None, 'PE0,4-PE1', 'egi'),
 ('CAMU18', 'Mukai Egi', '1,80', 160.0, '2', 98.0, 'Power-Up 5 kg', None, 'PE0,4-PE1', 'egi'),
 ('CAMU21', 'Mukai Egi', '2,10', 170.0, '2', 109.0, 'Power-Up 5 kg', None, 'PE0,4-PE1', 'egi'),
 ('CAMU24', 'Mukai Egi', '2,40', 200.0, '2', None, 'Power-Up 5 kg', None, 'PE0,4-PE1', 'egi'),
 ('CASU18', 'Surume Egi Travel', '1,80', 156.0, '3', 72.0, 'Power-Up 5 kg', None, 'PE0,4-PE1', 'egi'),
 ('CASU21', 'Surume Egi Travel', '2,10', 173.0, '3', 87.0, 'Power-Up 5 kg', None, 'PE0,4-PE1', 'egi'),
 ('CASU24', 'Surume Egi Travel', '2,40', 196.0, '3', 102.0, 'Power-Up 5 kg', None, 'PE0,4-PE1', 'egi'),
 ('CASU27', 'Surume Egi Travel', '2,70', 225.0, '3', 115.0, 'Power-Up 5 kg', None, 'PE0,4-PE1', 'egi'),
 # Nuba Tuna (σελ. 84)
 ('CJTW24', 'Tuna Winner', '2,40', 495.0, '2', 173.0, 'No Limits', '80-300gr', 'PE5-PE10', 'pop'),
 ('CJBU18', 'Bulldozer Tuna', '1,82', 495.0, '1', 182.0, 'No Limits', None, None, 'jig'),
 ('CJBU22', 'Bulldozer Tuna', '2,22', 603.0, '1', 222.0, 'No Limits', None, None, 'jig'),
 # spinning (σελ. 105-111)
 ('CANS125', 'Nuba Spin 1', '2,25', 142.0, '2', 188.0, 'ML/Regular', '3,5-17gr', None, 'cast'),
 ('CANS225', 'Nuba Spin 2', '2,25', 132.0, '2', 188.0, 'MH/Regular Fast', '10-35gr', None, 'cast'),
 ('CANS322', 'Nuba Spin 3', '2,24', 133.0, '2', 189.0, 'MH/Fast', '10-42gr', None, 'cast'),
 ('CANS324', 'Nuba Spin 3', '2,40', 137.0, '2', 202.0, 'MH/Fast', '10-42gr', None, 'cast'),
 ('CANS421', 'Nuba Spin 4', '2,10', 129.0, '2', 174.0, 'MH/Fast', '10-35gr', None, 'cast'),
 ('CANS527', 'Nuba Spin 5', '2,70', 160.0, '2', 140.0, 'H/Regular Fast', '10-35gr', None, 'cast'),
 ('CANS625', 'Nuba Spin 6', '2,50', 147.0, '2', 212.0, 'H/Regular Fast', '10-42gr', None, 'cast'),
 ('CANS722', 'Nuba Spin 7', '2,25', 159.0, '2', 189.0, 'H/Regular Fast', '15-50gr', None, 'cast'),
 ('CANS724', 'Nuba Spin 7', '2,40', 164.0, '2', 203.0, 'H/Regular Fast', '15-50gr', None, 'cast'),
 ('CANS825', 'Nuba Spin 8', '2,50', 156.0, '2', 212.0, 'M/Fast', '10-65gr', None, 'cast'),
 ('CANS929', 'Nuba Spin 9', '2,90', 218.0, '2', 150.0, 'H/Fast', '20-60gr', None, 'cast'),
 ('CANS9129', 'Nuba Spin 10', '2,90', 218.0, '2', 150.0, 'H/Fast', '30-90gr', None, 'cast'),
 ('CAKR21L', 'Krabi L', '2,10', 113.0, '2', 110.0, 'L/Medium Fast', '3,5-12gr', None, 'cast'),
 ('CAKR24L', 'Krabi L', '2,40', 122.0, '2', 126.0, 'L/Medium Fast', '3,5-12gr', None, 'cast'),
 ('CAKR21ML', 'Krabi ML', '2,10', 113.0, '2', 110.0, 'ML/Medium Fast', '7-21gr', None, 'cast'),
 ('CAKR24ML', 'Krabi ML', '2,40', 122.0, '2', 126.0, 'ML/Medium Fast', '7-21gr', None, 'cast'),
 ('CAKR24MH', 'Krabi MH', '2,40', 122.0, '2', 130.0, 'MH/Medium Fast', '10-40gr', None, 'cast'),
 ('CAKR27MH', 'Krabi MH', '2,70', 119.4, '2', 135.0, 'MH/Medium Fast', '10-40gr', None, 'cast'),
 ('CAKR30MH', 'Krabi MH', '3,00', 226.0, '2', 155.0, 'MH/Medium Fast', '10-40gr', None, 'cast'),
 ('CAKR27H', 'Krabi H', '2,70', 119.4, '2', 135.0, 'H/Fast', '20-70gr', None, 'cast'),
 ('CAKR30H', 'Krabi H', '3,00', 226.0, '2', 155.0, 'H/Fast', '20-70gr', None, 'cast'),
 ('CAKR36HH', 'Krabi HH', '3,60', 294.0, '2', 186.0, 'HH/Fast', '30-90gr', None, 'cast'),
 ('CAKR39HH', 'Krabi HH', '3,90', 320.0, '3', 137.0, 'HH/Fast', '40-120gr', None, 'cast'),
 ('CASH30', 'Shibasu', '3,00', 304.0, '2', 171.0, 'M/Fast', '30-60gr', None, 'cast'),
 ('CASH33', 'Shibasu', '3,30', 315.0, '2', 174.0, 'M/Fast', '30-60gr', None, 'cast'),
 ('CABS36', 'Bullsurf', '3,60', 290.0, '3', 129.0, 'H/Fast', '50-150gr', None, 'cast'),
 ('CABS39', 'Bullsurf', '3,90', 311.0, '3', 136.0, 'H/Fast', '50-150gr', None, 'cast'),
 ('CAKE21', 'Ken Sei Z Heavy', '2,10', 150.0, '2', 111.0, 'MH', '10-40gr', None, 'cast'),
 ('CAKM18', 'Ken Sei Z Medium', '1,80', 118.0, '2', 130.0, 'M', '7-21gr', None, 'cast'),
 ('CAKL18', 'Ken Sei Z Light', '1,80', 138.0, '2', 91.0, 'L', '0,8-10gr', None, 'cast'),
 ('CAKL24', 'Ken Sei Z Light', '2,40', 155.0, '2', 130.0, 'L', '0,8-10gr', None, 'cast'),
 ('CAKH30', 'Ken Sei Z Heavy HH', '3,00', 191.0, '2', 155.0, 'H', '15-60gr', None, 'cast'),
 ('CATE27', 'Terex', '2,70', 220.0, '2', 142.0, 'M/Fast', '20-60gr', None, 'cast'),
 ('CART27', 'Multipla Royal Top', '2,70', 265.0, '2', 140.0, 'HH/X-Fast', '50-100gr', None, 'cast'),
 ('CASB30', 'Superb All Round', '3,00', 206.0, '2', 106.0, 'M/Moderate', '10-60gr', None, 'cast'),
 ('CASB33', 'Superb All Round', '3,30', 225.0, '3', 115.0, 'M/Moderate', '10-60gr', None, 'cast'),
 ('CASB36', 'Superb All Round', '3,60', 242.0, '3', 126.0, 'H/Moderate', '20-80gr', None, 'cast'),
 ('CAGE21', 'Genius', '2,10', 132.0, '2', 181.0, 'M/Fast', '10-40gr', None, 'cast'),
]

SURF = {'Saikou Telesurf', 'Smaya Telesurf', 'Rocha Power', 'Marmara', 'Atalaia Flot'}
def g(x): return ('%g' % x).replace('.', ',')
def rows():
    out = []
    for ref, ser, L, w, sec, cl, act, cw, line, tech in R:
        Ls = L if '-' in L else ('%.2f' % float(L.replace(',', '.'))).replace('.', ',')
        name = ser + ' ' + Ls + ' m'
        if isinstance(cl, str):
            m = re.match(r'(\d+(?:,\d+)?)\s*(mt|m|cm)', cl); cl = float(m.group(1).replace(',', '.')) * (100 if m.group(2) != 'cm' else 1) if m else None
        lw = pe = None; cws = None
        if cw:
            c = cw.replace('GR', 'gr').replace(' gr', 'gr')
            m = re.match(r'^(\d+(?:,\d+)?)-(\d+(?:,\d+)?)gr', c)
            if m: lw = [float(m.group(1).replace(',', '.')), float(m.group(2).replace(',', '.'))]
            c = re.sub(r'(\d)gr', r'\1 g', c); c = re.sub(r'(\d)\s*(?:lb|Lb|LB)-', r'\1-', c); c = re.sub(r'(\d)\s*(?:lb|Lb|LB)', r'\1 lb', c).replace('lb-', '-')
            cws = c if re.match(r'^EGI', c) else ('CW ' + c if re.match(r'^\d', c) and ' lb' not in c else c)
        if line:
            m = re.match(r'PE(\d+(?:,\d+)?)-PE(\d+(?:,\d+)?)', line)
            if m: pe = [float(m.group(1).replace(',', '.')), float(m.group(2).replace(',', '.'))]
            line = line.replace('-PE', '-')
        secs = sec.replace('TIPS', 'tips').replace('TIP', 'tips').replace('Handle', 'handle').replace(' + ', '+').replace('+', ' + ') if sec else None
        parts = [Ls + ' m', cws, (g(w) + ' g') if w else None, act, line, (secs if ('tips' in secs or 'handle' in secs) else '1 section' if secs == '1' else secs + ' sections') if secs else None,
                 ('closed %s cm' % g(cl)) if cl else None,
                 'telescopic surf casting' if any(ser.startswith(s) for s in SURF) else None, 'ref. ' + ref]
        dd = {'model': 'Yuki ' + name, 'spec': ' · '.join(p for p in parts if p), 'tech': tech}
        if lw: dd['lw'] = lw
        if pe: dd['pe'] = pe
        out.append(['rod', 'Yuki', name, {k: dd[k] for k in ('model', 'spec', 'lw', 'pe', 'tech') if k in dd}])
    n = [r[2] for r in out]
    dup = {x for x in n if n.count(x) > 1}
    for r in out:  # ίδιο μήκος στην ίδια σειρά → ref στο όνομα
        if r[2] in dup: r[2] = r[2] + ' ' + re.search(r'ref\. (\S+)', r[3]['spec']).group(1); r[3]['model'] = 'Yuki ' + r[2]
    n = [r[2] for r in out]; assert len(n) == len(set(n))
    refs = [x[0] for x in R]; assert len(refs) == len(set(refs)), [x for x in refs if refs.count(x) > 1]
    return out

if __name__ == '__main__':
    o = rows(); json.dump(o, open(sys.argv[1], 'w'), ensure_ascii=False, indent=0)
    for r in o: print(r[2], '|', r[3]['spec'], '|', r[3]['tech'], r[3].get('lw'), r[3].get('pe'))
    print(len(o), 'rods')

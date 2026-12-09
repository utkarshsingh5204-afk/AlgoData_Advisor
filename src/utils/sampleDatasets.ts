export interface SampleDatasetDescriptor {
  id: string;
  label: string;
  fileName: string;
  description: string;
  csv: string;
}

export const SAMPLE_DATASETS: SampleDatasetDescriptor[] = [
  {
    id: 'telecom-churn',
    label: 'SaaS Customer Churn',
    fileName: 'saas_customer_churn.csv',
    description: 'Mixed numeric, categorical & missing values for churn classification',
    csv: `customer_id,signup_date,plan_tier,tenure_months,monthly_spend,support_tickets,avg_login_days_per_week,nps_score,auto_renew,churned
CUST-1001,2024-01-14,Pro,24,79.00,1,5.4,9,true,No
CUST-1002,2025-02-02,Basic,4,29.00,6,1.2,3,false,Yes
CUST-1003,2023-08-21,Enterprise,36,299.00,0,6.5,10,true,No
CUST-1004,2025-05-10,Pro,6,79.00,4,2.1,,false,Yes
CUST-1005,2024-07-19,Basic,14,29.00,2,4.0,7,true,No
CUST-1006,2025-07-01,Basic,2,29.00,7,0.8,2,false,Yes
CUST-1007,2023-11-12,Enterprise,30,299.00,1,5.9,8,true,No
CUST-1008,2024-04-05,Pro,18,79.00,3,3.5,6,true,No
CUST-1009,2025-04-28,Pro,5,79.00,5,1.6,4,false,Yes
CUST-1010,2024-09-30,Basic,11,29.00,1,4.8,,true,No
CUST-1011,2024-02-17,Enterprise,22,299.00,2,6.1,9,true,No
CUST-1012,2025-06-11,Basic,3,29.00,8,0.5,1,false,Yes
CUST-1013,2024-06-03,Pro,15,79.00,0,5.2,8,true,No
CUST-1014,2025-01-25,Pro,7,79.00,4,2.0,5,false,Yes
CUST-1015,2023-05-09,Enterprise,40,299.00,1,6.7,9,true,No
CUST-1016,2024-11-18,Basic,10,29.00,2,3.9,7,true,No
CUST-1017,2025-03-14,Pro,6,79.00,6,1.1,3,false,Yes
CUST-1018,2024-03-22,Pro,20,79.00,1,4.9,8,true,No
CUST-1019,2025-05-29,Basic,3,29.00,5,1.4,,false,Yes
CUST-1020,2023-12-04,Enterprise,28,299.00,0,6.2,10,true,No`,
  },
  {
    id: 'retail-sales-forecast',
    label: 'Retail Store Demand',
    fileName: 'retail_daily_demand.csv',
    description: 'Time-series & promotional drivers for demand forecasting',
    csv: `date,store_region,product_category,unit_price,discount_pct,is_weekend,foot_traffic,ad_spend_usd,units_sold,revenue_usd
2026-01-01,North,Electronics,199.99,10,false,420,180,38,6839.66
2026-01-02,North,Electronics,199.99,10,false,465,190,44,7919.60
2026-01-03,North,Electronics,199.99,15,true,710,260,79,13429.33
2026-01-04,North,Electronics,199.99,15,true,680,250,74,12579.37
2026-01-05,North,Electronics,199.99,0,false,390,120,26,5199.74
2026-01-06,North,Electronics,199.99,0,false,410,130,29,5799.71
2026-01-07,North,Electronics,199.99,5,false,445,145,35,6649.67
2026-01-08,North,Electronics,199.99,5,false,450,150,36,6839.66
2026-01-09,North,Electronics,199.99,10,false,510,200,49,8819.56
2026-01-10,North,Electronics,199.99,20,true,840,340,104,16639.17
2026-01-11,North,Electronics,199.99,20,true,815,320,98,15679.22
2026-01-12,North,Electronics,199.99,0,false,385,,25,4999.75
2026-01-13,North,Electronics,199.99,0,false,402,115,28,5599.72
2026-01-14,North,Electronics,199.99,5,false,430,140,33,6269.69
2026-01-15,North,Electronics,199.99,5,false,460,160,37,7029.65`,
  },
  {
    id: 'housing-valuation',
    label: 'Residential Property Pricing',
    fileName: 'property_valuations.csv',
    description: 'Numeric & neighborhood attributes for regression analysis',
    csv: `listing_id,neighborhood,sqft_living,bedrooms,bathrooms,year_built,lot_sqft,has_garage,distance_transit_km,sale_price_usd
H-501,Oakridge,2140,4,2.5,2008,5800,true,1.2,645000
H-502,Riverside,1480,3,2.0,1984,4200,true,0.6,472000
H-503,Downtown,980,2,1.0,2019,1100,false,0.2,438000
H-504,Oakridge,2680,4,3.0,2015,6900,true,1.8,789000
H-505,Hillcrest,3120,5,3.5,2021,8400,true,3.1,965000
H-506,Riverside,1620,3,2.0,1992,4600,true,0.9,510000
H-507,Downtown,1150,2,2.0,2020,1200,false,0.3,495000
H-508,Westwood,1890,3,2.5,2001,,true,2.4,562000
H-509,Hillcrest,2840,4,3.0,2017,7500,true,2.7,845000
H-510,Westwood,1340,2,1.5,1976,3900,false,1.9,398000
H-511,Oakridge,2290,4,2.5,2011,6100,true,1.4,678000
H-512,Riverside,1760,3,2.0,1998,4900,true,0.8,539000
H-513,Downtown,890,1,1.0,2016,950,false,0.1,389000
H-514,Hillcrest,3450,5,4.0,2023,9200,true,3.4,1120000
H-515,Westwood,1590,3,2.0,1989,4500,true,2.1,482000`,
  },
];

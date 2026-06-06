import { Test, TestingModule } from '@nestjs/testing';
import { MarketTrendsController } from './market-trends.controller';
import { MarketTrendsService } from './market-trends.service';

describe('MarketTrendsController', () => {
  let controller: MarketTrendsController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [MarketTrendsController],
      providers: [
        { provide: MarketTrendsService, useValue: { getDashboard: jest.fn(), getSectors: jest.fn() } },
      ],
    }).compile();

    controller = module.get<MarketTrendsController>(MarketTrendsController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});

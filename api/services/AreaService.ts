import { AreaRepo } from '../repositories/AreaRepo.js'
import { LampRepo } from '../repositories/LampRepo.js'

export class AreaService {
  private areaRepo = new AreaRepo()
  private lampRepo = new LampRepo()

  getAreaTree(): any[] {
    const areas = this.areaRepo.getAll()
    return areas.map(area => {
      const roads = this.areaRepo.getRoadsByAreaId(area.id)
      return {
        ...area,
        roads: roads.map(road => {
          const groups = this.areaRepo.getGroupsByRoadId(road.id)
          return {
            ...road,
            groups: groups.map(group => {
              const lamps = this.lampRepo.getByGroupId(group.id)
              return { ...group, lamps }
            })
          }
        })
      }
    })
  }
}
